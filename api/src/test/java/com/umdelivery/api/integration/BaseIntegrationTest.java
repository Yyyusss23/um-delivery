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

    public static class TestUser {
        public String token;
        public UserEntity user;
        public DriverEntity driver; // Optional
    }

    protected TestUser createTestUser(String email, String role) {
        TestUser result = new TestUser();

        if (userRepository.findByEmail(email).isPresent()) {
            UserEntity u = userRepository.findByEmail(email).get();
            result.user = u;
            result.token = jwtService.generateToken(u);
            // Try fetch driver
            driverRepository.findByUser_Id(u.getId()).ifPresent(d -> result.driver = d);
            return result;
        }

        UserEntity user = new UserEntity();
        user.setFullName("Test User");
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode("password"));
        user.setRole(role);

        result.user = userRepository.save(user);

        if ("DRIVER".equals(role)) {
            DriverEntity driver = new DriverEntity();
            driver.setDriverCode("DR-" + System.currentTimeMillis());
            driver.setName("Test Driver");
            driver.setAccountStatus("active");
            driver.setEmail(email); // Keep original email setting
            driver.setPhone("0123456789"); // Keep original phone setting
            driver.setUser(user);
            // ADDED: Fix RIDER_ID constraint
            driver.setRiderId("R-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase());
            result.driver = driverRepository.save(driver);
        }

        result.token = jwtService.generateToken(user);
        return result;
    }
}
