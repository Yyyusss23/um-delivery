package com.umdelivery.api.controller;

import com.umdelivery.api.service.ComplaintService;
import com.umdelivery.api.service.ComplaintService.ComplaintView;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

/**
 * Module 5, UC5.3: complaint tickets.
 *
 * POST  /orders/{id}/complaints   body { category, description }   sender or assigned driver
 * GET   /complaints?status=OPEN                                    admin: all, others: own
 * PATCH /complaints/{id}/status   body { status, resolutionNote? } admin only
 */
@RestController
public class ComplaintController {

    private final ComplaintService complaintService;

    public ComplaintController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    @PostMapping("/orders/{id}/complaints")
    public ResponseEntity<?> fileComplaint(@PathVariable("id") UUID orderId,
            @RequestBody Map<String, Object> body) {
        try {
            ComplaintView view = complaintService.file(orderId,
                    asText(body.get("category")), asText(body.get("description")));
            return ResponseEntity.status(201).body(view);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/complaints")
    public ResponseEntity<?> listComplaints(@RequestParam(name = "status", required = false) String status) {
        try {
            return ResponseEntity.ok(complaintService.list(status));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PatchMapping("/complaints/{id}/status")
    public ResponseEntity<?> changeStatus(@PathVariable("id") UUID id, @RequestBody Map<String, Object> body) {
        try {
            return ResponseEntity.ok(complaintService.changeStatus(id,
                    asText(body.get("status")), asText(body.get("resolutionNote"))));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private static String asText(Object value) {
        return value instanceof String s ? s : null;
    }
}
