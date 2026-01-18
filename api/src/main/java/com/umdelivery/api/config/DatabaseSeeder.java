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
                        PasswordEncoder passwordEncoder) {
                return args -> {
                        // Seed Admin User
                        seedAdminUser(userRepository, passwordEncoder);

                        // Seed minimal static locations (for dev/demo)
                        seedMinimalLocations(locationRepository);
                };
        }

        private void seedAdminUser(UserRepository userRepository, PasswordEncoder passwordEncoder) {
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
                logger.info("ADMIN USER SEEDED: " + adminEmail);
        }

        /**
         * Seed minimal known UM landmarks for dev/demo.
         * Full location data comes from admin-triggered OSM sync.
         */
        private void seedMinimalLocations(LocationRepository repo) {
                if (repo.count() > 0) {
                        logger.info("LOCATIONS EXIST: " + repo.count() + " (skipping seed)");
                        return;
                }

                // Key UM landmarks with approximate coordinates
                addLocation(repo, "FSKTM", "Faculty of Computer Science & IT", "academic", 3.1198, 101.6532);
                addLocation(repo, "KK1", "Kolej Kediaman Pertama", "residential", 3.1205, 101.6540);
                addLocation(repo, "KK3", "Kolej Kediaman Ketiga", "residential", 3.1215, 101.6550);
                addLocation(repo, "KK5", "Kolej Kediaman Kelima", "residential", 3.1185, 101.6525);
                addLocation(repo, "LIBRARY", "Perpustakaan Utama", "facility", 3.1210, 101.6550);
                addLocation(repo, "DTC", "Dewan Tunku Canselor", "facility", 3.1235, 101.6535);
                addLocation(repo, "FC-MAIN", "Food Court Utama", "food", 3.1200, 101.6560);
                addLocation(repo, "FEP", "Faculty of Economics", "academic", 3.1225, 101.6540);
                addLocation(repo, "ENGINEERING", "Faculty of Engineering", "academic", 3.1155, 101.6500);
                addLocation(repo, "LAW", "Faculty of Law", "academic", 3.1245, 101.6560);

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
