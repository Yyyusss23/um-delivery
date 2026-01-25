package com.umdelivery.api.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

public class StartupValidationTest {

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner();

    @Test
    void shouldFailWhenJwtSecretIsMissing() {
        contextRunner
                .withUserConfiguration(TestConfig.class)
                .withPropertyValues("application.security.jwt.secret-key=")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).hasRootCauseMessage(
                            "Startup validation failed: JWT_SECRET missing or too short (min 32 chars).");
                });
    }

    @Test
    void shouldFailWhenJwtSecretIsTooShort() {
        contextRunner
                .withUserConfiguration(TestConfig.class)
                .withPropertyValues("application.security.jwt.secret-key=short")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).hasRootCauseMessage(
                            "Startup validation failed: JWT_SECRET missing or too short (min 32 chars).");
                });
    }

    @Test
    void shouldSucceedWhenConfigIsValid() {
        contextRunner
                .withUserConfiguration(TestConfig.class)
                .withPropertyValues(
                        "application.security.jwt.secret-key=this-is-a-very-long-and-secure-secret-key-that-meets-requirements",
                        "cors.allowed-origins=http://localhost:3000",
                        "spring.profiles.active=test")
                .run(context -> assertThat(context).hasNotFailed());
    }

    @Configuration
    static class TestConfig {
        @Bean
        public StartupValidator startupValidator(
                org.springframework.core.env.Environment environment,
                @org.springframework.beans.factory.annotation.Value("${application.security.jwt.secret-key:}") String jwtSecret,
                @org.springframework.beans.factory.annotation.Value("${cors.allowed-origins:}") String corsOrigins) {
            // Context runner handling of profiles might need explicit setting if retrieving
            // via getActiveProfiles
            return new StartupValidator(environment, jwtSecret, corsOrigins, dataSource());
        }

        @Bean
        public DataSource dataSource() {
            return mock(DataSource.class);
        }
    }
}
