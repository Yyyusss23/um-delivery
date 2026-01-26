package com.umdelivery.api.controller;

import com.umdelivery.api.service.AuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;
    private final com.umdelivery.api.repository.DriverRepository driverRepository;
    private final com.umdelivery.api.repository.UserRepository userRepository;

    private final org.springframework.core.env.Environment environment;

    public AuthController(AuthService authService,
            com.umdelivery.api.repository.DriverRepository driverRepository,
            com.umdelivery.api.repository.UserRepository userRepository,
            org.springframework.core.env.Environment environment) {
        this.authService = authService;
        this.driverRepository = driverRepository;
        this.userRepository = userRepository;
        this.environment = environment;
    }

    @PostMapping("/register/student")
    public ResponseEntity<Map<String, Object>> registerStudent(@RequestBody AuthService.RegisterRequest request) {
        try {
            request.setRole("STUDENT");
            return ResponseEntity.ok(authService.register(request));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/register/driver")
    public ResponseEntity<Map<String, Object>> registerDriver(@RequestBody AuthService.RegisterRequest request) {
        try {
            request.setRole("DRIVER");
            return ResponseEntity.ok(authService.register(request));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<com.umdelivery.api.dto.AuthResponse> login(
            @RequestBody AuthService.AuthenticationRequest request) {
        return ResponseEntity.ok(authService.authenticate(request));
    }

    @PostMapping("/demo")
    public ResponseEntity<com.umdelivery.api.dto.AuthResponse> demoLogin(@RequestBody Map<String, String> request) {
        // Staff Engineer Hardening: Only allow this in 'dev' profile
        boolean isDev = false;
        for (String profile : environment.getActiveProfiles()) {
            if ("dev".equalsIgnoreCase(profile)) {
                isDev = true;
                break;
            }
        }
        if (!isDev) {
            return ResponseEntity.notFound().build();
        }

        String role = request.get("role");
        if (role == null)
            role = "STUDENT";

        // ... (rest of demo logic)
        String email;
        if ("ADMIN".equalsIgnoreCase(role))
            email = "admin@um.edu.my";
        else if ("DRIVER".equalsIgnoreCase(role))
            email = "ali@um.edu.my";
        else
            email = "john@siswa.um.edu.my"; // Student

        AuthService.AuthenticationRequest authReq = new AuthService.AuthenticationRequest();
        authReq.setEmail(email);
        authReq.setPassword("password");
        authReq.setRole(role);

        try {
            return ResponseEntity.ok(authService.authenticate(authReq));
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/me")
    public ResponseEntity<com.umdelivery.api.dto.UserDTO> getCurrentUser() {
        try {
            var auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
                return ResponseEntity.status(401).build();
            }

            var email = auth.getName();
            var user = userRepository.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            var userDto = new com.umdelivery.api.dto.UserDTO(user.getId(), user.getFullName(), user.getRole(),
                    user.getEmail(), user.getPhone());

            // Always attempt to fetch driver info if available (e.g. Admin acting as
            // driver)
            driverRepository.findByUser_Id(user.getId()).ifPresent(driver -> {
                userDto.setDriverId(driver.getId());
                userDto.setDriverCode(driver.getDriverCode());
                userDto.setVehicleType(driver.getVehicleType());
                userDto.setPlateNumber(driver.getPlateNumber());
                userDto.setStatus(driver.getStatus());
            });

            return ResponseEntity.ok(userDto);
        } catch (Exception e) {
            System.err.println("Auth Me Error: " + e.getMessage());
            return ResponseEntity.status(401).build();
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        // Stateless JWT logout is handled client-side by dropping the token.
        // We return 200 OK to satisfy the client call.
        return ResponseEntity.ok().build();
    }
}
