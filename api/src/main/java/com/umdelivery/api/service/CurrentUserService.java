package com.umdelivery.api.service;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.api.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.UUID;

/**
 * Single source of truth for Identity.
 * Replaces ad-hoc SecurityContextHolder calls and ID parameters.
 */
@Service
public class CurrentUserService {

    private final UserRepository userRepository;
    private final DriverRepository driverRepository;

    public CurrentUserService(UserRepository userRepository, DriverRepository driverRepository) {
        this.userRepository = userRepository;
        this.driverRepository = driverRepository;
    }

    /**
     * Get currently authenticated standard User (Student/Admin).
     * Returns empty if user is anonymous or is a Driver.
     */
    public Optional<UserEntity> getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return Optional.empty();
        }

        Object principal = auth.getPrincipal();
        if (principal instanceof UserEntity) {
            return Optional.of((UserEntity) principal);
        }

        // Fallback for non-standard auth (e.g. tests using strings?)
        // Ideally shouldn't happen with our JwtFilter
        return userRepository.findByEmail(auth.getName());
    }

    /**
     * Get currently authenticated Driver.
     * Returns empty if user is anonymous or is a standard User.
     */
    public Optional<DriverEntity> getCurrentDriver() {
        return getCurrentUser() // Resolves UserEntity from context (loaded by ID)
                .flatMap(user -> driverRepository.findByUser_Id(user.getId()));
    }

    /**
     * Require that the current user is a Driver.
     * 
     * @throws SecurityException if not a driver.
     */
    public DriverEntity requireDriver() {
        return getCurrentDriver()
                .orElseThrow(() -> new SecurityException("Access Denied: User is not a registered driver"));
    }

    /**
     * Require that the current user is a Student/Admin.
     * 
     * @throws SecurityException if not a standard user.
     */
    public UserEntity requireUser() {
        return getCurrentUser()
                .orElseThrow(() -> new SecurityException("Access Denied: User not found"));
    }

    /**
     * Check if current user is Admin.
     */
    public boolean isAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null)
            return false;
        return auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }
}
