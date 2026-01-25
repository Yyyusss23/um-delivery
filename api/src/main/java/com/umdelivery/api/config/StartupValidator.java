package com.umdelivery.api.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;
import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.Statement;
import java.util.Arrays;
import java.util.List;

@Component
public class StartupValidator {

    private static final Logger log = LoggerFactory.getLogger(StartupValidator.class);
    private final org.springframework.core.env.Environment environment;
    private final String jwtSecretKey;
    private final String corsOrigins;
    private final DataSource dataSource;

    public StartupValidator(
            org.springframework.core.env.Environment environment,
            @Value("${application.security.jwt.secret-key}") String jwtSecretKey,
            @Value("${cors.allowed-origins:}") String corsOrigins,
            DataSource dataSource) {
        this.environment = environment;
        this.jwtSecretKey = jwtSecretKey;
        this.corsOrigins = corsOrigins;
        this.dataSource = dataSource;
    }

    @PostConstruct
    public void validate() {
        validateJwtSecret();
        validateCors();
        validateDatabase();
        logConfigFingerprint();
    }

    private void validateJwtSecret() {
        if (jwtSecretKey == null || jwtSecretKey.length() < 32) {
            throw new IllegalStateException(
                    "Startup validation failed: JWT_SECRET missing or too short (min 32 chars).");
        }
    }

    private void validateCors() {
        // Spec Gap 1: Deterministic check
        // Rule: If profile == "dev", skip. Else, enforce non-empty.

        List<String> activeProfiles = Arrays.asList(environment.getActiveProfiles());
        boolean isDev = activeProfiles.contains("dev");

        if (isDev) {
            return; // Skip validation in dev
        }

        // For all other environments (including "test", "prod", or default), enforce
        // CORS.
        // NOTE: "test" profile typically sets this in application-test.properties, so
        // it should pass.

        if (corsOrigins == null || corsOrigins.isBlank()) {
            throw new IllegalStateException(
                    "Startup validation failed: CORS_ALLOWED_ORIGINS must be set in non-dev environments.");
        }
    }

    private void validateDatabase() {
        List<String> activeProfiles = Arrays.asList(environment.getActiveProfiles());
        if (activeProfiles.contains("test")) {
            return; // Skip DB check in test profile
        }

        try (Connection conn = dataSource.getConnection();
                Statement stmt = conn.createStatement()) {
            stmt.execute("SELECT 1");
        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Startup validation failed: Cannot connect to database (check DB_URL/credentials).", ex);
        }
    }

    private void logConfigFingerprint() {
        String profiles = Arrays.toString(environment.getActiveProfiles());
        String originsLog;

        if (corsOrigins == null || corsOrigins.isBlank()) {
            originsLog = "[]";
        } else {
            // Parse and trim for accurate logging
            originsLog = Arrays.toString(Arrays.stream(corsOrigins.split(","))
                    .map(String::trim)
                    .toArray(String[]::new));
        }

        boolean secretPresent = (jwtSecretKey != null && !jwtSecretKey.isBlank());
        int secretLength = (jwtSecretKey != null) ? jwtSecretKey.length() : 0;

        log.info("EVENT=CONFIG_FINGERPRINT profiles={} corsOrigins={} jwtSecretPresent={} jwtSecretLength={}",
                profiles, originsLog, secretPresent, secretLength);
    }
}
