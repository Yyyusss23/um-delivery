package com.umdelivery.api.integration;

import com.umdelivery.api.entity.OrderEntity;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC5.3: file and resolve complaint tickets. */
public class ComplaintControllerTest extends Module5FeedbackTestSupport {

    private String body(Object... kv) throws Exception {
        java.util.Map<String, Object> m = new java.util.LinkedHashMap<>();
        for (int i = 0; i < kv.length; i += 2) {
            m.put((String) kv[i], kv[i + 1]);
        }
        return objectMapper.writeValueAsString(m);
    }

    @Test
    void senderCanFileComplaintOnOwnOrder() throws Exception {
        TestUser u = createTestUser("c-sender@test.com", "STUDENT");
        OrderEntity o = order("ORD-C-1", u.user, "delivered", "C1-PICK");

        mockMvc.perform(post("/orders/{id}/complaints", o.getId())
                .header("Authorization", "Bearer " + u.token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("category", "damaged_item", "description", "The parcel was crushed on arrival")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.category").value("DAMAGED_ITEM"))
                .andExpect(jsonPath("$.priority").value("HIGH"))
                .andExpect(jsonPath("$.orderCode").value("ORD-C-1"));
    }

    @Test
    void strangerCannotFileComplaint() throws Exception {
        TestUser owner = createTestUser("c-owner@test.com", "STUDENT");
        String strangerToken = createTestUser("c-stranger@test.com", "STUDENT").token;
        OrderEntity o = order("ORD-C-2", owner.user, "delivered", "C2-PICK");

        mockMvc.perform(post("/orders/{id}/complaints", o.getId())
                .header("Authorization", "Bearer " + strangerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("category", "LATE_DELIVERY", "description", "It took far too long to arrive")))
                .andExpect(status().isForbidden());
    }

    @Test
    void invalidInputGivesBadRequest() throws Exception {
        TestUser u = createTestUser("c-bad@test.com", "STUDENT");
        OrderEntity o = order("ORD-C-3", u.user, "delivered", "C3-PICK");

        mockMvc.perform(post("/orders/{id}/complaints", o.getId())
                .header("Authorization", "Bearer " + u.token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("category", "NOISE", "description", "The driver played loud music")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Unknown complaint category: NOISE"));

        mockMvc.perform(post("/orders/{id}/complaints", o.getId())
                .header("Authorization", "Bearer " + u.token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("category", "OTHER", "description", "short")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void secondActiveComplaintOnSameOrderIsRejected() throws Exception {
        TestUser u = createTestUser("c-dup@test.com", "STUDENT");
        OrderEntity o = order("ORD-C-4", u.user, "delivered", "C4-PICK");
        String json = body("category", "WRONG_ITEM", "description", "I received a different parcel");

        mockMvc.perform(post("/orders/{id}/complaints", o.getId())
                .header("Authorization", "Bearer " + u.token)
                .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/orders/{id}/complaints", o.getId())
                .header("Authorization", "Bearer " + u.token)
                .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isConflict());
    }

    @Test
    void adminResolvesComplaintThroughTheWorkflow() throws Exception {
        TestUser u = createTestUser("c-flow@test.com", "STUDENT");
        String adminToken = createTestUser("c-admin@test.com", "ADMIN").token;
        OrderEntity o = order("ORD-C-5", u.user, "delivered", "C5-PICK");

        String created = mockMvc.perform(post("/orders/{id}/complaints", o.getId())
                .header("Authorization", "Bearer " + u.token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("category", "RUDE_BEHAVIOUR", "description", "The driver was rude at the door")))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String id = objectMapper.readTree(created).get("id").asText();

        // closing without a note is refused
        mockMvc.perform(patch("/complaints/{id}/status", id)
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON).content(body("status", "RESOLVED")))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/complaints/{id}/status", id)
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON).content(body("status", "IN_REVIEW")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_REVIEW"));

        mockMvc.perform(patch("/complaints/{id}/status", id)
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("status", "RESOLVED", "resolutionNote", "Driver warned, fee refunded")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"))
                .andExpect(jsonPath("$.resolutionNote").value("Driver warned, fee refunded"));

        // a resolved ticket cannot be reopened
        mockMvc.perform(patch("/complaints/{id}/status", id)
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON).content(body("status", "OPEN")))
                .andExpect(status().isConflict());
    }

    @Test
    void nonAdminCannotChangeStatus() throws Exception {
        TestUser u = createTestUser("c-nonadmin@test.com", "STUDENT");
        OrderEntity o = order("ORD-C-6", u.user, "delivered", "C6-PICK");
        String created = mockMvc.perform(post("/orders/{id}/complaints", o.getId())
                .header("Authorization", "Bearer " + u.token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("category", "OTHER", "description", "Something else went wrong here")))
                .andReturn().getResponse().getContentAsString();
        String id = objectMapper.readTree(created).get("id").asText();

        mockMvc.perform(patch("/complaints/{id}/status", id)
                .header("Authorization", "Bearer " + u.token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("status", "RESOLVED", "resolutionNote", "I resolve it myself")))
                .andExpect(status().isForbidden());
    }

    @Test
    void listShowsOwnComplaintsToUsersAndAllToAdmin() throws Exception {
        TestUser a = createTestUser("c-list-a@test.com", "STUDENT");
        TestUser b = createTestUser("c-list-b@test.com", "STUDENT");
        String adminToken = createTestUser("c-list-admin@test.com", "ADMIN").token;
        OrderEntity oa = order("ORD-C-7A", a.user, "delivered", "C7A-PICK");
        OrderEntity ob = order("ORD-C-7B", b.user, "delivered", "C7B-PICK");
        for (Object[] x : new Object[][] { { oa, a }, { ob, b } }) {
            mockMvc.perform(post("/orders/{id}/complaints", ((OrderEntity) x[0]).getId())
                    .header("Authorization", "Bearer " + ((TestUser) x[1]).token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(body("category", "LATE_DELIVERY", "description", "The delivery was very late")))
                    .andExpect(status().isCreated());
        }

        mockMvc.perform(get("/complaints").header("Authorization", "Bearer " + a.token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].orderCode").value("ORD-C-7A"));

        mockMvc.perform(get("/complaints").param("status", "OPEN")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        mockMvc.perform(get("/complaints").param("status", "bogus")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());
    }

    @Test
    void requestsWithoutTokenAreRejected() throws Exception {
        mockMvc.perform(get("/complaints")).andExpect(status().is4xxClientError());
    }

}
