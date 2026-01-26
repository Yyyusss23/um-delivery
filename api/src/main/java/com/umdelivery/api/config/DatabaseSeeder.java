package com.umdelivery.api.config;

import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.repository.UserRepository;
import com.umdelivery.api.repository.LocationRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.logging.Logger;

/**
 * Database seeder for initial data.
 * Seeds admin user and minimal static locations for dev sanity.
 * Full location data is loaded via admin-triggered OSM sync (never on startup).
 */
@Configuration
public class DatabaseSeeder {

        private static final Logger logger = Logger.getLogger(DatabaseSeeder.class.getName());

        @org.springframework.beans.factory.annotation.Value("${application.admin.email}")
        private String adminEmailStr;

        @org.springframework.beans.factory.annotation.Value("${application.admin.password}")
        private String adminPasswordStr;

        @Bean
        public CommandLineRunner initDatabase(UserRepository userRepository, LocationRepository locationRepository,
                        com.umdelivery.api.repository.DriverRepository driverRepository,
                        PasswordEncoder passwordEncoder) {
                return args -> {
                        // Seed Admin User
                        seedAdminUser(userRepository, driverRepository, passwordEncoder);

                        // Seed minimal static locations (for dev/demo)
                        seedMinimalLocations(locationRepository);
                };
        }

        private void seedAdminUser(UserRepository userRepository,
                        com.umdelivery.api.repository.DriverRepository driverRepository,
                        PasswordEncoder passwordEncoder) {
                String adminEmail = adminEmailStr;
                if (userRepository.findByEmail(adminEmail).isPresent()) {
                        logger.info("ADMIN USER EXISTS: " + adminEmail);
                        return;
                }

                UserEntity admin = new UserEntity();
                admin.setEmail(adminEmail);
                admin.setFullName("System Admin");
                admin.setPasswordHash(passwordEncoder.encode(adminPasswordStr));
                admin.setRole("ADMIN");
                userRepository.save(admin);

                // Create Driver Profile for Admin (for testing/demo)
                com.umdelivery.api.entity.DriverEntity driver = new com.umdelivery.api.entity.DriverEntity();
                driver.setUser(admin);
                driver.setRiderId("DR-ADMIN");
                driver.setDriverCode("DR-ADMIN");
                driver.setName("System Admin Driver");
                driver.setEmail(adminEmail);
                driver.setAccountStatus("active");
                driver.setCurrentLoad(0);
                driver.setMaxCapacity(5);
                driverRepository.save(driver);

                logger.info("ADMIN USER & DRIVER PROFILE SEEDED: " + adminEmail);
        }

        /**
         * Seed minimal known UM landmarks for dev/demo.
         * Coordinates verified from OpenStreetMap for Universiti Malaya, KL.
         * Full location data comes from admin-triggered OSM sync.
         */
        private void seedMinimalLocations(LocationRepository repo) {
                if (repo.count() > 0) {
                        logger.info("LOCATIONS EXIST: " + repo.count() + " (skipping seed)");
                        return;
                }

                // Key UM landmarks with verified coordinates (from OSM)
                // FSKTM - Faculty of Computer Science & IT
                addLocation(repo, "FSKTM", "Faculty of Computer Science & IT", "academic", 3.1217, 101.6549);

                // Residential Colleges (Kolej Kediaman)
                addLocation(repo, "KK1", "Kolej Kediaman Pertama", "residential", 3.1272, 101.6507);
                addLocation(repo, "KK3", "Kolej Kediaman Ketiga", "residential", 3.1288, 101.6530);
                addLocation(repo, "KK5", "Kolej Kediaman Kelima", "residential", 3.1304, 101.6475);
                addLocation(repo, "KK12", "Kolej Kediaman Ke-12", "residential", 3.1168, 101.6600);

                // Facilities
                addLocation(repo, "LIBRARY", "Perpustakaan Utama UM", "facility", 3.1218, 101.6533);
                addLocation(repo, "DTC", "Dewan Tunku Canselor", "facility", 3.1205, 101.6560);

                // Food
                addLocation(repo, "KPS-CAFE", "KPS Cafeteria", "food", 3.1223, 101.6541);

                // Academic Buildings
                addLocation(repo, "FEP", "Faculty of Economics & Administration", "academic", 3.1197, 101.6571);
                addLocation(repo, "ENGINEERING", "Faculty of Engineering", "academic", 3.1180, 101.6555);

                logger.info("MINIMAL LOCATIONS SEEDED: " + repo.count() + " (run /admin/osm/sync for full OSM data)");
        }

        private void addLocation(LocationRepository repo, String code, String name, String type, double lat,
                        double lng) {
                LocationEntity loc = new LocationEntity();
                loc.setCode(code);
                loc.setName(name);
                loc.setType(type);
                loc.setLatitude(lat);
                loc.setLongitude(lng);
                repo.save(loc);
        }
}
