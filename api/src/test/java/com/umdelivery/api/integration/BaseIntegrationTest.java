package com.umdelivery.api.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.api.repository.UserRepository;
import com.umdelivery.api.service.JwtService;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
public abstract class BaseIntegrationTest {

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected UserRepository userRepository;

    @Autowired
    protected DriverRepository driverRepository;

    @Autowired
    protected PasswordEncoder passwordEncoder;

    @Autowired
    protected JwtService jwtService;

    @BeforeEach
    void setUp() {
        // Transactional annotation handles rollback, but we can do explicit cleanup if
        // needed
    }

    protected String createTestUser(String email, String role) {
        if (userRepository.findByEmail(email).isPresent()) {
            return jwtService.generateToken(userRepository.findByEmail(email).get());
        }

        UserEntity user = new UserEntity();
        user.setFullName("Test User");
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode("password"));
        user.setRole(role);

        userRepository.save(user);

        if (role.equals("DRIVER")) {
            DriverEntity driver = new DriverEntity();
            driver.setDriverCode("DR-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
            driver.setAccountStatus("active");
            driver.setName(user.getFullName());
            driver.setEmail(email);
            driver.setPhone("0123456789");
            driver.setUser(user);
            driverRepository.save(driver);
        }

        return jwtService.generateToken(user);
    }
}
