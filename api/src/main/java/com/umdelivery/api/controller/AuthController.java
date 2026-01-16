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

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register/student")
    public ResponseEntity<Map<String, Object>> registerStudent(@RequestBody AuthService.RegisterRequest request) {
        request.setRole("STUDENT");
        return ResponseEntity.ok(authService.register(request));
    }

    @PostMapping("/register/driver")
    public ResponseEntity<Map<String, Object>> registerDriver(@RequestBody AuthService.RegisterRequest request) {
        request.setRole("DRIVER");
        return ResponseEntity.ok(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody AuthService.AuthenticationRequest request) {
        return ResponseEntity.ok(authService.authenticate(request));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> getCurrentUser(@AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Not authenticated"));
        }

        // In a real app, you might want to fetch fresh data from DB or just return
        // claims
        // For now, let's just return what we have from the Principal if it's rich
        // enough,
        // or re-fetch via email.
        // Let's re-fetch to be safe and consistent with previous behavior.
        // Actually, UserDetails in our case IS UserEntity (if we cast it), so we have
        // access to it.

        com.umdelivery.api.entity.UserEntity user = (com.umdelivery.api.entity.UserEntity) userDetails;

        return ResponseEntity.ok(Map.of(
                "id", user.getId(),
                "email", user.getEmail(),
                "name", user.getFullName(),
                "role", user.getRole(),
                // Add specific IDs if needed, e.g. querying DriverRepository if role is DRIVER
                // For now, simple user info.
                "message", "Authenticated as " + user.getUsername()));
    }
}
