package com.umdelivery.api.config;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.RouteEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.RouteRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.umdelivery.core.ds.MyHashMap;
import com.umdelivery.core.ds.MyHashMap.Entry;

@Configuration
public class DatabaseSeeder {

        @Bean
        CommandLineRunner initDatabase(LocationRepository locationRepository, RouteRepository routeRepository,
                        com.umdelivery.api.repository.OrderRepository orderRepository,
                        com.umdelivery.api.repository.DriverRepository driverRepository,
                        com.umdelivery.api.repository.BidRepository bidRepository,
                        com.umdelivery.api.repository.DispatchEventRepository dispatchEventRepository,
                        com.umdelivery.api.repository.UserRepository userRepository,
                        org.springframework.security.crypto.password.PasswordEncoder passwordEncoder) {
                return args -> {
                        // Check if DB is empty to avoid duplicates on restart
                        // if (locationRepository.count() > 0) {
                        // return;
                        // }

                        // FK Constraint: Must delete child tables first
                        bidRepository.deleteAll();
                        dispatchEventRepository.deleteAll();
                        orderRepository.deleteAll();

                        // Drivers and Routes depend on Locations
                        // Dispatch/Orders depend on Drivers
                        driverRepository.deleteAll();
                        routeRepository.deleteAll();

                        if (userRepository != null)
                                userRepository.deleteAll();

                        locationRepository.deleteAll(); // FORCE RESET for this fix

                        System.out.println("Seeding database with DETAILED UM Campus locations...");

                        // Seed a test driver
                        final DriverEntity testDriver;

                        // 1. Create User
                        if (userRepository != null) {
                                com.umdelivery.api.entity.UserEntity user = new com.umdelivery.api.entity.UserEntity();
                                user.setFullName("Ali Driver"); // Use setFullName
                                user.setEmail("ali@driver.com");
                                user.setPhone("0123456789");
                                user.setPasswordHash(passwordEncoder.encode("password")); // Use encoded password
                                user.setRole("DRIVER");
                                userRepository.save(user);

                                // 2. Create Driver
                                DriverEntity driver = new DriverEntity();
                                driver.setName("Ali Driver");
                                driver.setEmail("ali@driver.com");
                                driver.setPhone("0123456789");
                                // driver.setIdentityNumber("900101-14-1234"); // Removed: Not in Entity
                                // driver.setLicenseNumber("D12345678"); // Removed: Not in Entity
                                driver.setPlateNumber("WWA 1234");
                                driver.setVehicleType("motorcycle");
                                driver.setStatus("available");
                                driver.setAccountStatus("active");
                                driver.setDriverCode("DR-ALI"); // Fixed code we can target
                                driver.setPassword("password"); // Legacy field, kept for now
                                driver.setUser(user); // Link User
                                testDriver = driverRepository.save(driver);
                        } else {
                                testDriver = null;
                        }

                        // Helper map to build routes later
                        MyHashMap<String, LocationEntity> locs = new MyHashMap<>();

                        // ==========================================
                        // RESIDENTIAL COLLEGES (Verified Coordinates V2)
                        // ==========================================

                        // KK1 (ASTAR) - Verified
                        createLocation(locs, locationRepository, "kk1_admin", "KK1 (Kolej Kediaman Pertama)",
                                        "residential", 3.1174404, 101.6595893);
                        createLocation(locs, locationRepository, "kk1_cafe", "KK1 Cafeteria", "food", 3.11745,
                                        101.65960);

                        // KK2 (Tuanku Bahiyah) - Verified
                        createLocation(locs, locationRepository, "kk2_main", "KK2 (Tuanku Bahiyah)", "residential",
                                        3.1176489, 101.6572068);

                        // KK3 (Tunku Kurshiah) - Manual (Script missed)
                        createLocation(locs, locationRepository, "kk3_main", "KK3 (Tunku Kurshiah)", "residential",
                                        3.11820, 101.65820);

                        // KK4 (Bestari) - Verified
                        createLocation(locs, locationRepository, "kk4_main", "KK4 (Bestari)", "residential", 3.1250854,
                                        101.6496595);

                        // KK5 (Dayasari) - Verified
                        createLocation(locs, locationRepository, "kk5_main", "KK5 (Dayasari)", "residential", 3.1276801,
                                        101.6583894);

                        // KK6 (Ibnu Sina) - Verified
                        createLocation(locs, locationRepository, "kk6_main", "KK6 (Ibnu Sina)", "residential",
                                        3.1151004, 101.6550569);

                        // KK7 (Za'ba) - Verified
                        createLocation(locs, locationRepository, "kk7_main", "KK7 (Za'ba)", "residential", 3.1262206,
                                        101.6506369);

                        // KK8 (Kinabalu) - Verified
                        createLocation(locs, locationRepository, "kk8_main", "KK8 (Kinabalu)", "residential", 3.1298888,
                                        101.649261);

                        // KK9 (Tun Syed) - Verified
                        createLocation(locs, locationRepository, "kk9_main", "KK9 (Tun Syed)", "residential", 3.1212029,
                                        101.6454647);

                        // KK10 (Tun Ahmad Zaidi) - Verified
                        createLocation(locs, locationRepository, "kk10_main", "KK10 (Tun Ahmad Zaidi)", "residential",
                                        3.1310792, 101.6502899);

                        // KK11 (Ungku Aziz) - Verified
                        createLocation(locs, locationRepository, "kk11_main", "KK11 (Ungku Aziz)", "residential",
                                        3.1295155, 101.6607918);

                        // KK12 (Raja Dr Nazrin Shah) - Manual Refined V4 (Shifted South from V3)
                        createLocation(locs, locationRepository, "kk12_main", "KK12 (Raja Dr Nazrin Shah)",
                                        "residential", 3.12750, 101.66080);

                        // KK13 - Manual Refined V5 (Higher + Right from V4)
                        createLocation(locs, locationRepository, "kk13_blk_a", "KK13 Block A", "residential", 3.12050,
                                        101.63900);

                        // Other Housing
                        // IH - Manual Refined V7 (2x shift down from V6)
                        createLocation(locs, locationRepository, "intl_house", "International House", "residential",
                                        3.11960, 101.63750);

                        // ==========================================
                        // FACULTIES & ACADEMIC (Refined V2)
                        // ==========================================

                        // FSKTM (Computer Science) - Manual Refined V4 (Moved to old IH spot: Section
                        // 17)
                        createLocation(locs, locationRepository, "fsktm_main", "Fakulti Sains Komputer (FSKTM)",
                                        "academic", 3.12800, 101.65000);
                        createLocation(locs, locationRepository, "fsktm_cafe", "FSKTM Cafeteria", "food", 3.12810,
                                        101.65010);

                        // Engineering - Verified (V1)
                        createLocation(locs, locationRepository, "fac_kejuruteraan",
                                        "Fakulti Kejuruteraan (Engineering)", "academic", 3.1190994, 101.6556465);

                        // Science - Verified (V1)
                        createLocation(locs, locationRepository, "fac_sains", "Fakulti Sains (Science)", "academic",
                                        3.1218, 101.6592);

                        // Arts - Verified (V1)
                        createLocation(locs, locationRepository, "fac_sastera", "Fakulti Sastera (Arts)", "academic",
                                        3.1206271, 101.6507876);

                        // Law - Verified (V1)
                        createLocation(locs, locationRepository, "fac_undang_undang", "Fakulti Undang-Undang (Law)",
                                        "academic", 3.1180238, 101.6612325);

                        // Medicine - Verified (V1)
                        createLocation(locs, locationRepository, "fac_perubatan", "Fakulti Perubatan (Medicine)",
                                        "academic", 3.1151913, 101.6528649);

                        // Business - Mapcarta Refined
                        createLocation(locs, locationRepository, "fac_perniagaan", "Fakulti Perniagaan (Business)",
                                        "academic", 3.11860, 101.65276);

                        // Built Env - Verified (V1)
                        createLocation(locs, locationRepository, "fac_alam_bina", "Fakulti Alam Bina (Built Env)",
                                        "academic", 3.1162085, 101.6558587);

                        // Education - Verified (V1)
                        createLocation(locs, locationRepository, "fac_pendidikan", "Fakulti Pendidikan (Education)",
                                        "academic", 3.1201602, 101.6524882);

                        // ==========================================
                        // GENERAL FACILITIES
                        // ==========================================
                        // Main Library - Verified V2 (Perpustakaan Utama)
                        createLocation(locs, locationRepository, "main_lib", "Perpustakaan Utama (Main Lib)",
                                        "academic", 3.120396, 101.6540877);

                        createLocation(locs, locationRepository, "exam_hall", "Exam Hall (DTC)", "facility", 3.12050,
                                        101.65570);
                        createLocation(locs, locationRepository, "mosque", "Masjid Ar-Rahman", "facility", 3.1179226,
                                        101.6627744); // Verified V2
                        createLocation(locs, locationRepository, "ctr_sukan", "Pusat Sukan (Sports Ctr)", "facility",
                                        3.1301621, 101.6593175); // Verified V2
                        createLocation(locs, locationRepository, "klgate", "KL Gate", "facility", 3.11970, 101.65470);

                        System.out.println("...Seeding routes (simplified mesh)...");

                        // Connect Major Hubs (Simplified Mesh) to ensure graph connectivity
                        // We connect nearby nodes

                        // KK Cluster 1 (Main Campus)
                        createRoute(routeRepository, locs.get("kk1_admin"), locs.get("fac_sastera"), 200);
                        createRoute(routeRepository, locs.get("kk1_admin"), locs.get("fac_undang_undang"), 300);

                        // KK Cluster 2 (East)
                        createRoute(routeRepository, locs.get("kk3_main"), locs.get("kk4_main"), 100);
                        createRoute(routeRepository, locs.get("kk4_main"), locs.get("fac_kejuruteraan"), 250);
                        createRoute(routeRepository, locs.get("kk5_main"), locs.get("fac_kejuruteraan"), 150);

                        // Academic Core
                        createRoute(routeRepository, locs.get("main_lib"), locs.get("fac_sastera"), 250);
                        createRoute(routeRepository, locs.get("main_lib"), locs.get("fac_perniagaan"), 300);
                        createRoute(routeRepository, locs.get("main_lib"), locs.get("fsktm_main"), 150);
                        createRoute(routeRepository, locs.get("fsktm_main"), locs.get("fac_sains"), 400);

                        // Connect Cafes to their Blocks
                        // Connect Cafes to their Blocks
                        for (Entry<String, LocationEntity> entry : locs.entrySet()) { // MyLinkedList implements
                                // Iterable
                                String k = entry.getKey();
                                LocationEntity v = entry.getValue();
                                if (k.endsWith("_cafe")) {
                                        // Try to find matching main block
                                        String prefix = k.replace("_cafe", "");
                                        LocationEntity main = locs.get(prefix + "_main");
                                        if (main == null)
                                                main = locs.get(prefix + "_blk_a"); // Try Block A
                                        if (main == null)
                                                main = locs.get(prefix + "_admin"); // Try Admin

                                        if (main != null) {
                                                createRoute(routeRepository, v, main, 50); // 50m walk
                                        }
                                }
                        }

                        // Connect distant KKs
                        createRoute(routeRepository, locs.get("kk9_main"), locs.get("kk13_blk_a"), 400);
                        createRoute(routeRepository, locs.get("kk13_blk_a"), locs.get("fsktm_main"), 1200); // Far path

                        // Bridge Route to connect Clusters (Science to Engineering)
                        createRoute(routeRepository, locs.get("fac_sains"), locs.get("fac_kejuruteraan"), 600);

                        // ==========================================
                        // MOCK ORDERS
                        // ==========================================
                        System.out.println("...Seeding mock orders...");
                        // orderRepository.deleteAll(); // Optional: Clear old orders

                        createOrder(orderRepository, "ORD-001", "Ali Standby", locs.get("kk1_admin"),
                                        locs.get("fsktm_main"), "pending", null, 5.00);
                        createOrder(orderRepository, "ORD-002", "Siti Late", locs.get("kk13_blk_a"),
                                        locs.get("fac_kejuruteraan"), "pending", null, 8.50);
                        createOrder(orderRepository, "ORD-003", "John Hungry", locs.get("kk4_main"),
                                        locs.get("kk1_cafe"), "pending", null, 3.00);
                        createOrder(orderRepository, "ORD-004", "Tan Study", locs.get("main_lib"),
                                        locs.get("kk12_main"), "pending", null, 6.00); // Unassigned
                        createOrder(orderRepository, "ORD-005", "Kumar Gym", locs.get("ctr_sukan"),
                                        locs.get("kk10_main"), "pending", null, 4.50);

                        // Assign Driver to a location (FSKTM) to enable pathfinding
                        if (testDriver != null) {
                                testDriver.setCurrentLocation(locs.get("fsktm_main"));
                                driverRepository.save(testDriver);
                        }

                        System.out.println("Database seeding completed with " + locs.size() + " locations.");
                };
        }

        private void createOrder(com.umdelivery.api.repository.OrderRepository repo, String code, String studentName,
                        LocationEntity pickup, LocationEntity delivery, String status, DriverEntity driver,
                        Double price) {
                if (repo.existsByOrderCode(code))
                        return;

                com.umdelivery.api.entity.OrderEntity order = new com.umdelivery.api.entity.OrderEntity();
                order.setOrderCode(code);
                order.setStudentName(studentName);
                order.setPickupLocation(pickup);
                order.setDeliveryLocation(delivery);
                order.setStatus(status);
                order.setPriority(1);
                order.setAssignedDriver(driver);
                order.setDescription("Mock order for testing");
                order.setRequiresCare(false);
                order.setOfferPrice(price);
                repo.save(order);
        }

        private void createLocation(MyHashMap<String, LocationEntity> map, LocationRepository repo,
                        String code, String name, String type, double lat, double lng) {
                LocationEntity loc = new LocationEntity();
                loc.setCode(code);
                loc.setName(name);
                loc.setType(type);
                loc.setLatitude(lat);
                loc.setLongitude(lng);
                map.put(code, repo.save(loc));
        }

        private void createRoute(RouteRepository repo, LocationEntity from, LocationEntity to, int distance) {
                if (from == null || to == null)
                        return;

                // Check if connection exists (in either direction) to satisfy unique constraint
                // "routes_unique_undirected"
                boolean exists = repo.findByFromLocationIdAndToLocationId(from.getId(), to.getId()).isPresent()
                                || repo.findByFromLocationIdAndToLocationId(to.getId(), from.getId()).isPresent();

                if (exists) {
                        return;
                }

                // Create A -> B (Graph builder must handle bidirectionality if needed)
                RouteEntity route = new RouteEntity();
                route.setFromLocation(from);
                route.setToLocation(to);
                route.setDistanceM(distance);
                repo.save(route);

                // Do NOT save reverse route (B -> A) as it violates the unique constraint on
                // (LEAST(from, to), GREATEST(from, to))
                // The graph builder logic will need to ensure connectivity is bidirectional if
                // required.
        }
}
