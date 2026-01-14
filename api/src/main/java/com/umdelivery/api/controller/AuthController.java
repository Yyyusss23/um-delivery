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
        rider.put("role", "rider");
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
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String password = request.get("password");

        if (email == null || password == null) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Email and password are required");
            error.put("code", "VALIDATION_ERROR");
            return ResponseEntity.badRequest().body(error);
        }

        Map<String, Object> user = DEMO_USERS.get(email);
        if (user == null || !user.get("password").equals(password)) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Invalid credentials");
            error.put("code", "AUTH_FAILED");
            return ResponseEntity.status(401).body(error);
        }

        String token = UUID.randomUUID().toString();
        TOKENS.put(token, user);

        Map<String, Object> userResponse = new LinkedHashMap<>();
        userResponse.put("id", user.get("id"));
        userResponse.put("email", user.get("email"));
        userResponse.put("name", user.get("name"));
        userResponse.put("role", user.get("role"));

        if (user.containsKey("riderId")) {
            userResponse.put("riderId", user.get("riderId"));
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

        Map<String, Object> user = DEMO_USERS.get(email);
        String token = UUID.randomUUID().toString();
        TOKENS.put(token, user);

        Map<String, Object> userResponse = new LinkedHashMap<>();
        userResponse.put("id", user.get("id"));
        userResponse.put("email", user.get("email"));
        userResponse.put("name", user.get("name"));
        userResponse.put("role", user.get("role"));

        Map<String, Object> response = new HashMap<>();
        response.put("user", userResponse);
        response.put("token", token);

        return ResponseEntity.ok(response);
    }
}
