package com.umdelivery.api.controller;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.api.service.CurrentUserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/driver/documents")
public class DriverDocumentController {

    private static final long MAX_FILE_SIZE = 500 * 1024; // 500KB
    private final DriverRepository driverRepository;
    private final CurrentUserService currentUserService;

    public DriverDocumentController(DriverRepository driverRepository, CurrentUserService currentUserService) {
        this.driverRepository = driverRepository;
        this.currentUserService = currentUserService;
    }

    @PostMapping("/upload")
    public ResponseEntity<Map<String, Object>> uploadDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam("type") String type // 'photo' or 'papers'
    ) {
        try {
            // 1. Auth Check
            Optional<DriverEntity> driverOpt = currentUserService.getCurrentDriver();
            if (driverOpt.isEmpty()) {
                return ResponseEntity.status(403).body(Map.of("error", "Not authenticated as driver"));
            }
            DriverEntity driver = driverOpt.get();

            // 2. Validate Size
            if (file.getSize() > MAX_FILE_SIZE) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "File too large. Max 500KB allowed.",
                        "code", "FILE_TOO_LARGE"));
            }

            // 3. Validate Type (MIME)
            String contentType = file.getContentType();
            if (contentType == null || (!contentType.equals("image/jpeg") && !contentType.equals("image/png"))) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Invalid file type. Only JPEG and PNG allowed.",
                        "code", "INVALID_FILE_TYPE"));
            }

            // 4. Convert to Base64
            byte[] bytes = file.getBytes();
            if (bytes.length == 0) {
                return ResponseEntity.badRequest().body(Map.of("error", "Empty file"));
            }
            String base64Image = "data:" + contentType + ";base64," + Base64.getEncoder().encodeToString(bytes);

            // 5. Save to DB
            if ("photo".equalsIgnoreCase(type)) {
                driver.setVehiclePhotoUrl(base64Image);
            } else if ("papers".equalsIgnoreCase(type)) {
                driver.setVehiclePapers(base64Image);
            } else {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Invalid document type. Use 'photo' or 'papers'."));
            }

            driverRepository.save(driver);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Document uploaded successfully",
                    "type", type));

        } catch (IOException e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "Failed to process image: " + e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Unexpected error: " + e.getMessage()));
        }
    }

    /**
     * GET /driver/documents - Retrieve current driver's documents
     * Returns the URLs/base64 data for vehicle photo and papers
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getDocuments() {
        Optional<DriverEntity> driverOpt = currentUserService.getCurrentDriver();
        if (driverOpt.isEmpty()) {
            return ResponseEntity.status(403).body(Map.of("error", "Not authenticated as driver"));
        }
        DriverEntity driver = driverOpt.get();

        // Build response with document info
        java.util.LinkedHashMap<String, Object> response = new java.util.LinkedHashMap<>();
        response.put("driverId", driver.getId().toString());

        // Vehicle Photo
        response.put("vehiclePhotoUrl", driver.getVehiclePhotoUrl());
        response.put("hasVehiclePhoto", driver.getVehiclePhotoUrl() != null && !driver.getVehiclePhotoUrl().isEmpty());

        // Vehicle Papers/License
        response.put("vehiclePapers", driver.getVehiclePapers());
        response.put("hasVehiclePapers", driver.getVehiclePapers() != null && !driver.getVehiclePapers().isEmpty());

        return ResponseEntity.ok(response);
    }

    /**
     * DELETE /driver/documents/{type} - Remove a specific document
     */
    @DeleteMapping("/{type}")
    public ResponseEntity<Map<String, Object>> deleteDocument(@PathVariable("type") String type) {
        Optional<DriverEntity> driverOpt = currentUserService.getCurrentDriver();
        if (driverOpt.isEmpty()) {
            return ResponseEntity.status(403).body(Map.of("error", "Not authenticated as driver"));
        }
        DriverEntity driver = driverOpt.get();

        if ("photo".equalsIgnoreCase(type)) {
            driver.setVehiclePhotoUrl(null);
        } else if ("papers".equalsIgnoreCase(type)) {
            driver.setVehiclePapers(null);
        } else {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Invalid document type. Use 'photo' or 'papers'."));
        }

        driverRepository.save(driver);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Document removed successfully",
                "type", type));
    }
}
