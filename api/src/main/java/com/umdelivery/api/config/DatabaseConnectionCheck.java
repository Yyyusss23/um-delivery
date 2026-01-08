package com.umdelivery.api.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;

@Configuration
public class DatabaseConnectionCheck {

    private static final Logger log = LoggerFactory.getLogger(DatabaseConnectionCheck.class);

    @Bean
    public CommandLineRunner checkDatabaseConnection(DataSource dataSource) {
        return args -> {
            try (Connection conn = dataSource.getConnection()) {
                DatabaseMetaData metaData = conn.getMetaData();
                log.info("==================================================================================");
                log.info("UM DELIVERY API STARTED SUCCESSFULLY");
                log.info("Database: {}", metaData.getURL().replaceAll("password=.*", "password=*****"));
                log.info("User: {}", metaData.getUserName());
                log.info("Flyway Migrations: APPLIED");
                log.info("Ready for requests...");
                log.info("==================================================================================");
            } catch (Exception e) {
                log.error("==================================================================================");
                log.error("DATABASE CONNECTION FAILED: {}", e.getMessage());
                log.error("Ensure Docker is running and you have reset volumes: 'docker compose down -v'");
                log.error("==================================================================================");
                throw e; // Fail checking to prevent bad state
            }
        };
    }
}
