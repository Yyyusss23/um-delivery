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
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already in use");
        }

        var user = new UserEntity();
        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());
        user.setPhone(request.getPhone());

        userRepository.save(user);

        // If user is a driver, create a Driver Profile
        if ("DRIVER".equalsIgnoreCase(request.getRole())) {
            createDriverProfile(user, request);
        }

        var jwtToken = jwtService.generateToken(user);
        Map<String, Object> extraClaims = new HashMap<>();
        extraClaims.put("userId", user.getId());
        extraClaims.put("role", user.getRole());

        // Return Auth Response
        return Map.of(
                "token", jwtToken,
                "user", Map.of(
                        "id", user.getId(),
                        "email", user.getEmail(),
                        "name", user.getFullName(),
                        "role", user.getRole()));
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

    public Map<String, Object> authenticate(AuthenticationRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()));

        var user = userRepository.findByEmail(request.getEmail())
                .orElseThrow();

        Map<String, Object> extraClaims = new HashMap<>();
        extraClaims.put("userId", user.getId());
        extraClaims.put("role", user.getRole());

        var jwtToken = jwtService.generateToken(extraClaims, user);

        return Map.of(
                "token", jwtToken,
                "user", Map.of(
                        "id", user.getId(),
                        "email", user.getEmail(),
                        "name", user.getFullName(),
                        "role", user.getRole()));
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
    }
}
