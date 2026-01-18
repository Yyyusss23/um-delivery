package com.umdelivery.api.config;

import com.umdelivery.api.repository.UserRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class ApplicationConfig {

    private final UserRepository userRepository;
    private final com.umdelivery.api.repository.DriverRepository driverRepository;

    public ApplicationConfig(UserRepository userRepository,
            com.umdelivery.api.repository.DriverRepository driverRepository) {
        this.userRepository = userRepository;
        this.driverRepository = driverRepository;
    }

    @Bean
    public UserDetailsService userDetailsService() {
        return username -> {
            // Priority 1: Check standard users (students, admins)
            java.util.Optional<com.umdelivery.api.entity.UserEntity> user = userRepository.findByEmail(username);
            if (user.isPresent()) {
                return user.get();
            }

            // Priority 2: Check drivers
            java.util.Optional<com.umdelivery.api.entity.DriverEntity> driver = driverRepository.findByEmail(username);
            if (driver.isPresent()) {
                return driver.get();
            }

            throw new UsernameNotFoundException("User not found: " + username);
        };
    }

    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(userDetailsService());
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
