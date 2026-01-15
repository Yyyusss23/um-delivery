package com.umdelivery.api.config;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.RouteEntity;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.repository.RouteRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/**
 * Seed data loader for development and H2 profiles.
 * Run with: mvn -pl api spring-boot:run -Dspring-boot.run.profiles=h2
 */
@Configuration
@Profile("dev")
public class DevDataConfig {

    @Bean
    public CommandLineRunner dataLoader(LocationRepository locationRepo,
            RouteRepository routeRepo,
            DriverRepository driverRepo,
            OrderRepository orderRepo) {
        return args -> {
            System.out.println("DevDataConfig: Seed data disabled in favor of DatabaseSeeder.");
            // Logic moved to DatabaseSeeder.java to ensure single source of truth
        };
    }
}
