package com.umdelivery.api.config;

import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.logging.Logger;

@Configuration
public class DatabaseSeeder {

        private static final Logger logger = Logger.getLogger(DatabaseSeeder.class.getName());

        @org.springframework.beans.factory.annotation.Value("${application.admin.email}")
        private String adminEmailStr;

        @org.springframework.beans.factory.annotation.Value("${application.admin.password}")
        private String adminPasswordStr;

        @Bean
        public CommandLineRunner initDatabase(UserRepository userRepository, PasswordEncoder passwordEncoder) {
                return args -> {
                        String adminEmail = adminEmailStr;
                        if (userRepository.findByEmail(adminEmail).isPresent()) {
                                logger.info("ADMIN USER EXISTS (Skipping Seed): " + adminEmail);
                                return;
                        }

                        UserEntity admin = new UserEntity();
                        admin.setEmail(adminEmail);
                        admin.setFullName("System Admin");
                        admin.setPasswordHash(passwordEncoder.encode(adminPasswordStr));

                        // Ensure role is exactly what the system expects.
                        admin.setRole("ADMIN");

                        userRepository.save(admin);
                        logger.info("ADMIN USER SEEDED: " + adminEmail);
                };
        }
}
