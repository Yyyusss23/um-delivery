package com.umdelivery.api.integration;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.RatingEntity;
import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.repository.RatingRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC5.4 (flag low-rated drivers) and UC5.5 (forecast demand). */
public class AnalyticsControllerTest extends Module5FeedbackTestSupport {

    @Autowired
    private RatingRepository ratingRepository;

    private void rate(OrderEntity order, int stars) {
        RatingEntity r = new RatingEntity();
        r.setOrder(order);
        r.setRaterType("sender");
        r.setRating(stars);
        ratingRepository.save(r);
    }

    private DriverEntity driverWithCode(String email, String code) {
        DriverEntity d = createTestUser(email, "DRIVER").driver;
        d.setDriverCode(code);
        return driverRepository.save(d);
    }

    private OrderEntity deliveredBy(String code, UserEntity sender, DriverEntity driver, String pickup) {
        OrderEntity o = order(code, sender, "delivered", pickup);
        o.setAssignedDriver(driver);
        return orderRepository.save(o);
    }

    @Test
    void lowRatedDriverIsFlaggedAndGoodDriverIsNot() throws Exception {
        String adminToken = createTestUser("an-admin@test.com", "ADMIN").token;
        UserEntity sender = createTestUser("an-sender@test.com", "STUDENT").user;
        DriverEntity bad = driverWithCode("an-bad-driver@test.com", "DR-AN-BAD");
        DriverEntity good = driverWithCode("an-good-driver@test.com", "DR-AN-GOOD");

        int[] badStars = { 1, 2, 2 };
        for (int i = 0; i < badStars.length; i++) {
            rate(deliveredBy("ORD-AN-B" + i, sender, bad, "AN-PICK"), badStars[i]);
        }
        for (int i = 0; i < 3; i++) {
            rate(deliveredBy("ORD-AN-G" + i, sender, good, "AN-PICK"), 5);
        }

        mockMvc.perform(get("/analytics/flagged-drivers").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.driverCode == 'DR-AN-BAD')]", hasSize(1)))
                .andExpect(jsonPath("$[?(@.driverCode == 'DR-AN-BAD')].severity").value("CRITICAL"))
                .andExpect(jsonPath("$[?(@.driverCode == 'DR-AN-BAD')].ratingCount").value(3))
                .andExpect(jsonPath("$[?(@.driverCode == 'DR-AN-GOOD')]", hasSize(0)));
    }

    @Test
    void driverWithTooFewRatingsIsNotFlagged() throws Exception {
        String adminToken = createTestUser("an2-admin@test.com", "ADMIN").token;
        UserEntity sender = createTestUser("an2-sender@test.com", "STUDENT").user;
        DriverEntity driver = driverWithCode("an2-driver@test.com", "DR-AN2");
        rate(deliveredBy("ORD-AN2-1", sender, driver, "AN2-PICK"), 1);
        rate(deliveredBy("ORD-AN2-2", sender, driver, "AN2-PICK"), 1);

        mockMvc.perform(get("/analytics/flagged-drivers").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.driverCode == 'DR-AN2')]", hasSize(0)));
    }

    @Test
    void demandForecastListsPickupLocationsWithOrders() throws Exception {
        String adminToken = createTestUser("an3-admin@test.com", "ADMIN").token;
        UserEntity sender = createTestUser("an3-sender@test.com", "STUDENT").user;
        for (int i = 0; i < 3; i++) {
            order("ORD-AN3-" + i, sender, "pending", "AN3-LIBRARY");
        }

        mockMvc.perform(get("/analytics/demand-forecast").param("days", "7").param("limit", "500")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.locationName == 'AN3-LIBRARY')]", hasSize(24)))
                .andExpect(jsonPath("$[?(@.locationName == 'AN3-LIBRARY' && @.expectedOrders > 0)]", hasSize(1)));
    }

    @Test
    void analyticsAreAdminOnly() throws Exception {
        String studentToken = createTestUser("an4-student@test.com", "STUDENT").token;
        mockMvc.perform(get("/analytics/flagged-drivers").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/analytics/demand-forecast").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void invalidParametersGiveBadRequest() throws Exception {
        String adminToken = createTestUser("an5-admin@test.com", "ADMIN").token;
        mockMvc.perform(get("/analytics/flagged-drivers").param("days", "0")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/analytics/demand-forecast").param("limit", "1000")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());
    }
}
