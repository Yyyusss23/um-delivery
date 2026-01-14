package com.umdelivery.api.config;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.RiderEntity;
import com.umdelivery.api.entity.RouteEntity;
import com.umdelivery.api.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/**
 * Seed data loader for development and H2 profiles.
 * Run with: mvn -pl api spring-boot:run -Dspring-boot.run.profiles=h2
 */
@Configuration
@Profile({ "dev", "h2" })
public class DevDataConfig {

    @Bean
    CommandLineRunner seedData(LocationRepository locationRepo,
            RouteRepository routeRepo,
            RiderRepository riderRepo,
            OrderRepository orderRepo) {
        return args -> {
            // Skip if data already exists
            if (locationRepo.count() > 0) {
                System.out.println("Seed data already exists, skipping...");
                return;
            }

            System.out.println("Loading seed data...");

            // Create locations
            LocationEntity mainGate = createLocation(locationRepo, "Main Gate", "Main Gate", "entrance");
            LocationEntity library = createLocation(locationRepo, "Library", "Central Library", "building");
            LocationEntity cafeteria = createLocation(locationRepo, "Cafeteria", "Main Cafeteria", "food");
            LocationEntity engineering = createLocation(locationRepo, "Engineering Block", "Faculty of Engineering",
                    "building");
            LocationEntity science = createLocation(locationRepo, "Science Block", "Faculty of Science", "building");
            LocationEntity sports = createLocation(locationRepo, "Sports Complex", "Sports Complex", "facility");
            LocationEntity hostelA = createLocation(locationRepo, "Hostel A", "Residential Hostel A", "hostel");
            LocationEntity hostelB = createLocation(locationRepo, "Hostel B", "Residential Hostel B", "hostel");
            LocationEntity admin = createLocation(locationRepo, "Admin Building", "Administration Building",
                    "building");
            LocationEntity student = createLocation(locationRepo, "Student Center", "Student Activity Center",
                    "facility");

            // Create routes (undirected graph edges)
            createRoute(routeRepo, mainGate, library, 100);
            createRoute(routeRepo, mainGate, admin, 150);
            createRoute(routeRepo, library, cafeteria, 80);
            createRoute(routeRepo, library, engineering, 120);
            createRoute(routeRepo, cafeteria, student, 60);
            createRoute(routeRepo, cafeteria, science, 90);
            createRoute(routeRepo, engineering, science, 70);
            createRoute(routeRepo, science, sports, 110);
            createRoute(routeRepo, sports, hostelA, 80);
            createRoute(routeRepo, sports, hostelB, 100);
            createRoute(routeRepo, hostelA, hostelB, 50);
            createRoute(routeRepo, student, hostelA, 130);
            createRoute(routeRepo, admin, student, 90);

            // Create riders
            RiderEntity rider1 = createRider(riderRepo, "R001", "Ali", mainGate);
            RiderEntity rider2 = createRider(riderRepo, "R002", "Mei Ling", cafeteria);
            RiderEntity rider3 = createRider(riderRepo, "R003", "Raj", sports);

            // Create sample orders
            createOrder(orderRepo, "ORD001", "Ahmad", cafeteria, hostelA, 1);
            createOrder(orderRepo, "ORD002", "Sarah", library, engineering, 2);
            createOrder(orderRepo, "ORD003", "Wei Ming", cafeteria, hostelB, 1);

            System.out.println("Seed data loaded: " +
                    locationRepo.count() + " locations, " +
                    routeRepo.count() + " routes, " +
                    riderRepo.count() + " riders, " +
                    orderRepo.count() + " orders");
        };
    }

    private LocationEntity createLocation(LocationRepository repo, String code, String name, String type) {
        LocationEntity loc = new LocationEntity();
        loc.setCode(code);
        loc.setName(name);
        loc.setType(type);
        return repo.save(loc);
    }

    private void createRoute(RouteRepository repo, LocationEntity from, LocationEntity to, int distance) {
        RouteEntity route = new RouteEntity();
        route.setFromLocation(from);
        route.setToLocation(to);
        route.setDistanceM(distance);
        repo.save(route);
    }

    private RiderEntity createRider(RiderRepository repo, String code, String name, LocationEntity location) {
        RiderEntity rider = new RiderEntity();
        rider.setRiderCode(code);
        rider.setName(name);
        rider.setCurrentLocation(location);
        rider.setStatus("available");
        return repo.save(rider);
    }

    private void createOrder(OrderRepository repo, String code, String student,
            LocationEntity pickup, LocationEntity delivery, int priority) {
        OrderEntity order = new OrderEntity();
        order.setOrderCode(code);
        order.setStudentName(student);
        order.setPickupLocation(pickup);
        order.setDeliveryLocation(delivery);
        order.setPriority(priority);
        order.setStatus("pending");
        order.setOrderTime(System.currentTimeMillis());
        repo.save(order);
    }
}
