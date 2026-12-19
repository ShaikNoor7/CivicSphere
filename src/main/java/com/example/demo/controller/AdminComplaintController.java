
package com.example.demo.controller;

import java.net.URI;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.demo.entity.Complaint;
import com.example.demo.entity.ComplaintImage;
import com.example.demo.service.ComplaintService;
import com.example.demo.repository.ComplaintRepository;

@RestController
@RequestMapping("/api/admin/complaints")
public class AdminComplaintController {

    private final ComplaintRepository complaintRepository;
    private final ComplaintService complaintService;

    private static final DateTimeFormatter FORMATTER =
            DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    public AdminComplaintController(
            ComplaintRepository complaintRepository,
            ComplaintService complaintService) {

        this.complaintRepository = complaintRepository;
        this.complaintService = complaintService;
    }

    // ==========================================
    // 1. GET ALL COMPLAINTS
    // ==========================================

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> findAll() {

        List<Complaint> complaints = complaintRepository.findAll();

        List<Map<String, Object>> response = new ArrayList<>();

        for (Complaint complaint : complaints) {

            Map<String, Object> data = new LinkedHashMap<>();

            data.put("id", complaint.getId());
            data.put("title", complaint.getTitle());
            data.put("description", complaint.getDescription());
            data.put("category", complaint.getCategory());
            data.put("department", complaint.getDepartment());
            data.put("priority", complaint.getPriority());
            data.put("address", complaint.getAddress());
            data.put("city", complaint.getCity());
            data.put("pincode", complaint.getPincode());
            data.put("landmark", complaint.getLandmark());
            data.put("status", complaint.getStatus());

            data.put(
                    "createdAt",
                    complaint.getCreatedAt() != null
                            ? complaint.getCreatedAt().format(FORMATTER)
                            : null
            );

            data.put(
                    "createdAtDate",
                    complaint.getCreatedAt() != null
                            ? complaint.getCreatedAt().toLocalDate().toString()
                            : null
            );

            // Citizen information
            if (complaint.getCitizen() != null) {

                data.put(
                        "citizenName",
                        complaint.getCitizen().getFullName()
                );

                data.put(
                        "citizenEmail",
                        complaint.getCitizen().getEmail()
                );

            } else {

                data.put("citizenName", "Unknown");
                data.put("citizenEmail", "Not available");
            }

            response.add(data);
        }

        return ResponseEntity.ok(response);
    }

    // ==========================================
    // 2. UPDATE COMPLAINT DEPARTMENT
    // ==========================================

    @PutMapping("/{id}/department")
    public ResponseEntity<Map<String, Object>> updateDepartment(
            @PathVariable Long id,
            @RequestBody Map<String, String> request) {

        String department = request.get("department");

        Complaint updatedComplaint =
                complaintService.updateComplaintDepartment(id, department);

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("message", "Department updated successfully.");
        response.put("complaintId", updatedComplaint.getId());
        response.put("department", updatedComplaint.getDepartment());

        return ResponseEntity.ok(response);
    }

    // ==========================================
    // 3. GET COMPLAINT IMAGES - ADMIN
    // ==========================================

    @GetMapping("/{complaintId}/images")
    public ResponseEntity<?> getComplaintImages(
            @PathVariable Long complaintId) {

        if (complaintId == null || complaintId <= 0) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid complaint ID."));
        }

        if (!complaintRepository.existsById(complaintId)) {

            return ResponseEntity.notFound().build();
        }

        try {

            List<Map<String, Object>> images =
                    complaintService.getComplaintImages(complaintId);

            List<Map<String, Object>> response = new ArrayList<>();

            for (Map<String, Object> image : images) {

                Map<String, Object> imageData =
                        new LinkedHashMap<>(image);

                Object imageId = imageData.get("id");

                // Do not expose internal storage information.
                imageData.remove("imagePath");

                imageData.put(
                        "imageUrl",
                        "/api/admin/complaints/"
                                + complaintId
                                + "/images/"
                                + imageId
                );

                response.add(imageData);
            }

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {

            e.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body(Map.of(
                            "message",
                            "Unable to retrieve complaint images."
                    ));
        }
    }

    // ==========================================
    // 4. GET ACTUAL COMPLAINT IMAGE - CLOUDINARY
    // ==========================================

    @GetMapping("/{complaintId}/images/{imageId}")
    public ResponseEntity<?> getComplaintImage(
            @PathVariable Long complaintId,
            @PathVariable Long imageId) {

        if (complaintId == null || complaintId <= 0
                || imageId == null || imageId <= 0) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message",
                            "Invalid complaint or image ID."
                    ));
        }

        if (!complaintRepository.existsById(complaintId)) {

            return ResponseEntity.notFound().build();
        }

        try {

            ComplaintImage image =
                    complaintService.getComplaintImage(
                            complaintId,
                            imageId
                    );

            String imageUrl = image.getImagePath();

            if (imageUrl == null || imageUrl.isBlank()) {

                return ResponseEntity.notFound().build();
            }

            URI uri = URI.create(imageUrl);

            // Only allow HTTPS Cloudinary image URLs.
            if (!"https".equalsIgnoreCase(uri.getScheme())
                    || uri.getHost() == null
                    || !uri.getHost().equalsIgnoreCase("res.cloudinary.com")) {

                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of(
                                "message",
                                "Invalid image location."
                        ));
            }

            return ResponseEntity.status(HttpStatus.FOUND)
                    .location(uri)
                    .header(
                            HttpHeaders.CACHE_CONTROL,
                            "private, no-store"
                    )
                    .build();

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message",
                            "Invalid image URL."
                    ));

        } catch (RuntimeException e) {

            e.printStackTrace();

            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of(
                            "message",
                            "Complaint image not found."
                    ));
        }

    } // End of getComplaintImage()

    // ==========================================
    // 5. DELETE COMPLAINT IMAGE - ADMIN
    // ==========================================

    @DeleteMapping("/{complaintId}/images/{imageId}")
    public ResponseEntity<Map<String, Object>> deleteComplaintImage(
            @PathVariable Long complaintId,
            @PathVariable Long imageId) {

        Map<String, Object> response = new LinkedHashMap<>();

        if (complaintId == null || complaintId <= 0
                || imageId == null || imageId <= 0) {

            response.put(
                    "message",
                    "Invalid complaint or image ID."
            );

            return ResponseEntity.badRequest().body(response);
        }

        if (!complaintRepository.existsById(complaintId)) {

            response.put("message", "Complaint not found.");

            return ResponseEntity.status(404).body(response);
        }

        try {

            complaintService.deleteComplaintImage(
                    complaintId,
                    imageId
            );

            response.put(
                    "message",
                    "Complaint image deleted successfully."
            );

            response.put("complaintId", complaintId);
            response.put("imageId", imageId);

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {

            response.put("message", e.getMessage());

            return ResponseEntity.badRequest().body(response);

        } catch (RuntimeException e) {

            e.printStackTrace();

            response.put(
                    "message",
                    "Unable to delete complaint image."
            );

            return ResponseEntity.internalServerError().body(response);
        }
    }
}
