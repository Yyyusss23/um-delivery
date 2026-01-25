package com.umdelivery.api.integration;

import com.umdelivery.api.entity.UserEntity;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public class ErrorHandlingTest extends BaseIntegrationTest {

    private String token;

    @BeforeEach
    void setup() {
        TestUser user = createTestUser("error-test@um.edu.my", "STUDENT");
        this.token = user.token;
    }

    @Test
    void shouldReturn400ForInvalidUuid() throws Exception {
        // "invalid-uuid" is not a valid UUID string
        // Should trigger MethodArgumentTypeMismatchException (if converted) or
        // IllegalArgumentException
        // We expect GlobalExceptionHandler to catch it and return 400
        mockMvc.perform(get("/orders/invalid-uuid")
                .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"))
                .andExpect(jsonPath("$.message").value("Invalid request parameter or identifier format"));
    }
}
