package com.umdelivery.api.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * REST controller for authentication.
 * REWRITTEN: Strict manual map construction.
 */
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final com.umdelivery.api.repository.DriverRepository driverRepository;

    public AuthController(com.umdelivery.api.repository.DriverRepository driverRepository) {
        this.driverRepository = driverRepository;
    }

    // Demo users for development
    private static final Map<String, Map<String, Object>> DEMO_USERS = new HashMap<>();
    private static final Map<String, Map<String, Object>> TOKENS = new HashMap<>();

    static {
        // Admin
        Map<String, Object> admin = new HashMap<>();
        admin.put("id", "usr_admin");
        admin.put("email", "admin@um.edu.my");
        admin.put("name", "Admin User");
        admin.put("role", "admin");
        admin.put("password", "admin123");
        DEMO_USERS.put("admin@um.edu.my", admin);

        // Rider
        Map<String, Object> rider = new HashMap<>();
        rider.put("id", "usr_rider");
        rider.put("email", "rider@um.edu.my");
        rider.put("name", "Ali Rahman");
        rider.put("role", "rider"); // legacy role name
        rider.put("riderId", "rdr_ali");
        rider.put("password", "rider123");
        DEMO_USERS.put("rider@um.edu.my", rider);

        // Student
        Map<String, Object> student = new HashMap<>();
        student.put("id", "usr_student");
        student.put("email", "student@um.edu.my");
        student.put("name", "Alice Tan");
        student.put("role", "student");
        student.put("studentId", "stu_alice");
        student.put("password", "student123");
        DEMO_USERS.put("student@um.edu.my", student);

        // Requested Super User
        Map<String, Object> osman = new HashMap<>();
        osman.put("id", "usr_osman");
        osman.put("email", "osmanaminshareef40@gmail.com");
        osman.put("name", "Osman Shareef");
        osman.put("role", "admin");
        osman.put("password", "q8p3Z*Pa");
        DEMO_USERS.put("osmanaminshareef40@gmail.com", osman);
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String driverCode = request.get("code"); // 'code' from frontend
        String password = request.get("password");

        if ((email == null && driverCode == null) || password == null) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Email/Code and password are required");
            error.put("code", "VALIDATION_ERROR");
            return ResponseEntity.badRequest().body(error);
        }

        // 1. Try Demo Users first (for backward compatibility/admin)
        // Also check if driverCode is actually an email for a demo user
        String lookupKey = email;
        if (lookupKey == null && driverCode != null && driverCode.contains("@")) {
            lookupKey = driverCode;
        }

        if (lookupKey != null && DEMO_USERS.containsKey(lookupKey)) {
            Map<String, Object> user = DEMO_USERS.get(lookupKey);
            if (user.get("password").equals(password)) {
                return generateTokenResponse(user);
            }
        }

        // 2. Try Database Providers

        // Driver Login (by Code OR Email)
        if (driverCode != null) {
            com.umdelivery.api.entity.DriverEntity driver = driverRepository.findByDriverCode(driverCode).orElse(null);

            // Fallback: If code lookup failed, try email lookup (in case frontend sent
            // email as
            // 'code')
            if (driver == null && driverCode.contains("@")) {
                driver = driverRepository.findByEmail(driverCode).orElse(null);
            }

            if (driver != null) {
                // Check password (plain text match as per simplistic impl)
                if (driver.getPassword() != null && driver.getPassword().equals(password)) {
                    // Check account status
                    if ("pending".equalsIgnoreCase(driver.getAccountStatus())) {
                        return ResponseEntity.status(401)
                                .body(Map.of("error", "Account pending approval", "code", "AUTH_PENDING"));
                    }
                    if ("rejected".equalsIgnoreCase(driver.getAccountStatus())
                            || "banned".equalsIgnoreCase(driver.getAccountStatus())) {
                        return ResponseEntity.status(401)
                                .body(Map.of("error", "Account suspended", "code", "AUTH_SUSPENDED"));
                    }

                    Map<String, Object> userMap = new HashMap<>();
                    userMap.put("id", driver.getId().toString());
                    userMap.put("name", driver.getName());
                    userMap.put("email", driver.getEmail());
                    userMap.put("role", "driver");
                    userMap.put("driverId", driver.getDriverCode()); // Frontend expects driverId

                    return generateTokenResponse(userMap);
                }
            }
        }

        // Default Failure
        Map<String, Object> error = new HashMap<>();
        error.put("error", "Invalid credentials");
        error.put("code", "AUTH_FAILED");
        return ResponseEntity.status(401).body(error);
    }

    private ResponseEntity<Map<String, Object>> generateTokenResponse(Map<String, Object> user) {
        String token = UUID.randomUUID().toString();
        TOKENS.put(token, user);

        Map<String, Object> userResponse = new LinkedHashMap<>();
        userResponse.put("id", user.get("id"));
        userResponse.put("email", user.get("email"));
        userResponse.put("name", user.get("name"));
        userResponse.put("role", user.get("role"));

        if (user.containsKey("driverId")) {
            userResponse.put("driverId", user.get("driverId"));
        }
        if (user.containsKey("riderId")) {
            userResponse.put("driverId", user.get("riderId")); // map riderId to driverId
        }
        if (user.containsKey("studentId")) {
            userResponse.put("studentId", user.get("studentId"));
        }

        Map<String, Object> response = new HashMap<>();
        response.put("user", userResponse);
        response.put("token", token);
        response.put("expiresAt", System.currentTimeMillis() + 86400000); // 24 hours

        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Authorization required");
            error.put("code", "AUTH_REQUIRED");
            return ResponseEntity.status(401).body(error);
        }

        String token = authHeader.substring(7);
        Map<String, Object> user = TOKENS.get(token);

        if (user == null) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Invalid or expired token");
            error.put("code", "AUTH_REQUIRED");
            return ResponseEntity.status(401).body(error);
        }

        Map<String, Object> userResponse = new LinkedHashMap<>();
        userResponse.put("id", user.get("id"));
        userResponse.put("email", user.get("email"));
        userResponse.put("name", user.get("name"));
        userResponse.put("role", user.get("role"));

        return ResponseEntity.ok(userResponse);
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            TOKENS.remove(token);
        }
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/demo")
    public ResponseEntity<Map<String, Object>> demoLogin(@RequestBody Map<String, String> request) {
        String role = request.get("role");

        if (role == null) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Role is required");
            return ResponseEntity.badRequest().body(error);
        }

        String email = null;
        if ("admin".equalsIgnoreCase(role))
            email = "admin@um.edu.my";
        else if ("rider".equalsIgnoreCase(role))
            email = "rider@um.edu.my";
        else if ("student".equalsIgnoreCase(role))
            email = "student@um.edu.my";

        if (email == null) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Invalid role");
            return ResponseEntity.badRequest().body(error);
        }

        Map<String, Object> user = new HashMap<>(DEMO_USERS.get(email));

        // CRITICAL: Link Rider Demo Login to the Real Database Driver (DR-ALI)
        if ("rider".equalsIgnoreCase(role) || "driver".equalsIgnoreCase(role)) {
            com.umdelivery.api.entity.DriverEntity realDriver = driverRepository.findByDriverCode("DR-ALI")
                    .orElse(driverRepository.findByEmail("ali@driver.com").orElse(null));

            if (realDriver != null) {
                user.put("id", realDriver.getId().toString()); // Use Real UUID
                user.put("driverId", realDriver.getDriverCode());
                user.put("name", realDriver.getName());
                user.put("email", realDriver.getEmail());
            }
        }

        String token = UUID.randomUUID().toString();
        TOKENS.put(token, user);

        Map<String, Object> userResponse = new LinkedHashMap<>();
        userResponse.put("id", user.get("id"));
        userResponse.put("email", user.get("email"));
        userResponse.put("name", user.get("name"));
        userResponse.put("role", user.get("role"));

        if (user.containsKey("driverId")) {
            userResponse.put("driverId", user.get("driverId"));
        }
        if (user.containsKey("riderId")) {
            userResponse.put("driverId", user.get("riderId"));
        }
        if (user.containsKey("studentId")) {
            userResponse.put("studentId", user.get("studentId"));
        }

        Map<String, Object> response = new HashMap<>();
        response.put("user", userResponse);
        response.put("token", token);

        return ResponseEntity.ok(response);
    }
}
