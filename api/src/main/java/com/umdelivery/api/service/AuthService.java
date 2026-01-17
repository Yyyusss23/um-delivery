package com.umdelivery.api.service;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.api.repository.UserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final DriverRepository driverRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(AuthService.class);

    public AuthService(UserRepository userRepository,
            DriverRepository driverRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.driverRepository = driverRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }

    @Transactional
    public Map<String, Object> register(RegisterRequest request) {
        try {
            UserEntity user;
            if (userRepository.existsByEmail(request.getEmail())) {
                // Scenario: User exists -> Check if we can add a new role/profile
                user = userRepository.findByEmail(request.getEmail()).orElseThrow();

                // Validate password to prove ownership before "upgrading" account
                if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
                    throw new RuntimeException("Email already in use / Invalid password");
                }

                log.info("DEBUG REGISTER: Upgrade existing user {} to role {}", user.getEmail(), request.getRole());
            } else {
                // New User Registration
                user = new UserEntity();
                user.setFullName(request.getFullName());
                user.setEmail(request.getEmail().toLowerCase()); // Canonicalize email
                if (request.getPassword() != null) {
                    log.info("DEBUG REGISTER: Email={}, RawPwd='{}', Len={}",
                            request.getEmail(),
                            request.getPassword(),
                            request.getPassword().length());
                }
                String encoded = passwordEncoder.encode(request.getPassword());
                log.info("DEBUG REGISTER: Encoded={}", encoded);
                user.setPasswordHash(encoded);

                // Default role is the one registered with, but system supports multimode via
                // entity existence
                user.setRole(request.getRole());
                user.setPhone(request.getPhone());
                user = userRepository.save(user);
            }

            // If user is registering as a driver, create/ensure Driver Profile exists
            if ("DRIVER".equalsIgnoreCase(request.getRole())) {
                if (driverRepository.findByUser_Id(user.getId()).isPresent()) {
                    throw new RuntimeException("Driver profile already exists for this account");
                }
                createDriverProfile(user, request);
            }

            // Ensure UserEntity implements UserDetails or handle conversion
            var jwtToken = jwtService.generateToken(user);

            // Build base User Map
            Map<String, Object> userMap = new HashMap<>();
            userMap.put("id", user.getId());
            userMap.put("email", user.getEmail());
            userMap.put("name", user.getFullName());
            userMap.put("role", request.getRole());

            // If Driver, fetch and append driver details immediately
            if ("DRIVER".equalsIgnoreCase(request.getRole())) {
                driverRepository.findByUser_Id(user.getId()).ifPresent(d -> {
                    userMap.put("driverId", d.getId());
                    userMap.put("driverCode", d.getDriverCode());
                    userMap.put("status", d.getStatus());
                });
            }

            // Return Auth Response
            Map<String, Object> responseMap = new HashMap<>();
            responseMap.put("token", jwtToken);
            responseMap.put("user", userMap);

            return responseMap;
        } catch (Exception e) {
            log.error("Registration Error", e);
            throw e;
        }
    }

    private void createDriverProfile(UserEntity user, RegisterRequest request) {
        DriverEntity driver = new DriverEntity();
        driver.setName(user.getFullName());
        driver.setEmail(user.getEmail());
        driver.setPhone(user.getPhone());
        driver.setUser(user);

        // Generate a unique driver code
        // Simple logic: DR- + First 8 chars of UUID
        String code = "DR-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        driver.setDriverCode(code);

        // Defaults
        driver.setStatus("offline");
        driver.setAccountStatus("pending");
        driver.setPassword(request.getPassword()); // Legacy field

        driverRepository.save(driver);
    }

    // ... (authenticate method)

    /**
     * Authenticates the user and returns a token.
     * Supports "Dual Persona":
     * - If user has Driver Profile, they can act as Driver.
     * - Everyone can act as Student (Sender).
     * - The token logic here defaults to the user's "Primary" role stored in DB,
     * BUT we should probably allow requesting a specific context.
     * For now, to fix the user issue "Don't mix roles", we rely on the client
     * using the token correctly.
     * 
     * Improvement: If I am a Driver, I get a token with role=DRIVER.
     * If I want to be a Student, I should technically get a role=STUDENT token?
     * 
     * Let's check `UserEntity.getRole()`. It returns the string stored in DB.
     * If I upgraded from Student -> Driver, my DB role might still be Student
     * (unless I updated it).
     * In the register() change above, I didn't explicitly overwrite the role if it
     * exists.
     * 
     * Let's update the logic to set the DB role to the *most privileged* or *most
     * recent*?
     * Or better, Login Response should indicate capabilities.
     */
    public com.umdelivery.api.dto.AuthResponse authenticate(AuthenticationRequest request) {
        log.info("DEBUG LOGIN: Email={}, RoleRequest={}", request.getEmail(), request.getRole());

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail().toLowerCase(),
                        request.getPassword()));

        var user = userRepository.findByEmail(request.getEmail().toLowerCase())
                .orElseThrow();

        // --- DUAL PERSONA LOGIC ---
        // If user requested a specific role, validation is required.
        // If no role requested, default to stored primary role (or STUDENT fallback).

        String targetRole = request.getRole();
        if (targetRole != null) {
            // Validate capability
            boolean isDriver = driverRepository.findByUser_Id(user.getId()).isPresent();

            if ("DRIVER".equalsIgnoreCase(targetRole)) {
                if (!isDriver) {
                    throw new RuntimeException("User does not have Driver profile");
                }
                // Temporarily swap role in memory for token generation
                user.setRole("DRIVER");
            } else if ("STUDENT".equalsIgnoreCase(targetRole)) {
                // Everyone is a student/sender
                user.setRole("STUDENT");
            }
        }

        var token = jwtService.generateToken(user);

        com.umdelivery.api.dto.UserDto userDto = new com.umdelivery.api.dto.UserDto(user);

        // If currently acting as Driver, populate driver details
        if ("DRIVER".equalsIgnoreCase(user.getRole())) {
            driverRepository.findByUser_Id(user.getId()).ifPresent(driver -> {
                userDto.setDriverId(driver.getId());
                userDto.setDriverCode(driver.getDriverCode());
                userDto.setStatus(driver.getStatus());
            });
        }

        return new com.umdelivery.api.dto.AuthResponse(token, userDto);
    }

    // DTOs
    public static class RegisterRequest {
        private String fullName;
        private String email;
        private String password;
        private String role;
        private String phone;

        // Getters and Setters
        public String getFullName() {
            return fullName;
        }

        public void setFullName(String fullName) {
            this.fullName = fullName;
        }

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }

        public String getRole() {
            return role;
        }

        public void setRole(String role) {
            this.role = role;
        }

        public String getPhone() {
            return phone;
        }

        public void setPhone(String phone) {
            this.phone = phone;
        }
    }

    public static class AuthenticationRequest {
        private String email;
        private String password;
        private String role; // Optional requested role

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }

        public String getRole() {
            return role;
        }

        public void setRole(String role) {
            this.role = role;
        }
    }
}
