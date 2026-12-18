package com.example.demo.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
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

    @Value("${app.upload.dir:uploads/complaints}")
    private String uploadDirectory;

    private static final DateTimeFormatter FORMATTER =
            DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    public AdminComplaintController(
            ComplaintRepository complaintRepository,
            ComplaintService complaintService) {

        this.complaintRepository = complaintRepository;
        this.complaintService = complaintService;
    }

    // ==========================================
    // GET ALL COMPLAINTS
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

            // Display date and time
            data.put(
                    "createdAt",
                    complaint.getCreatedAt() != null
                            ? complaint.getCreatedAt().format(FORMATTER)
                            : null
            );

            // ISO date for frontend date filtering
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
    // UPDATE COMPLAINT DEPARTMENT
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
    // GET COMPLAINT IMAGES - ADMIN
    // ==========================================

    @GetMapping("/{complaintId}/images")
    public ResponseEntity<?> getComplaintImages(
            @PathVariable Long complaintId) {

        if (complaintId == null || complaintId <= 0) {

            return ResponseEntity.badRequest()
                    .body("Invalid complaint ID.");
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

            return ResponseEntity.internalServerError()
                    .body("Unable to retrieve complaint images.");
        }
    }

    // ==========================================
    // GET ACTUAL COMPLAINT IMAGE - ADMIN
    // ==========================================

    @GetMapping("/{complaintId}/images/{imageId}")
    public ResponseEntity<?> getComplaintImage(
            @PathVariable Long complaintId,
            @PathVariable Long imageId) {

        if (complaintId == null || complaintId <= 0
                || imageId == null || imageId <= 0) {

            return ResponseEntity.badRequest()
                    .body("Invalid complaint or image ID.");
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

            Path uploadRoot = Paths.get(uploadDirectory)
                    .toAbsolutePath()
                    .normalize();

            Path imagePath = Paths.get(image.getImagePath())
                    .toAbsolutePath()
                    .normalize();

            // Prevent access outside upload directory
            if (!imagePath.startsWith(uploadRoot)) {

                return ResponseEntity.status(403)
                        .body("Access to this image is not allowed.");
            }

            if (!Files.exists(imagePath)
                    || !Files.isRegularFile(imagePath)
                    || !Files.isReadable(imagePath)) {

                return ResponseEntity.notFound().build();
            }

            String contentType = image.getContentType();

            if (contentType == null
                    || !(contentType.equals("image/jpeg")
                    || contentType.equals("image/png")
                    || contentType.equals("image/webp"))) {

                return ResponseEntity.badRequest()
                        .body("Unsupported image format.");
            }

            Resource resource = new UrlResource(imagePath.toUri());

            if (!resource.exists() || !resource.isReadable()) {

                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            "inline"
                    )
                    .body(resource);

        } catch (RuntimeException e) {

            return ResponseEntity.notFound().build();

        } catch (IOException e) {

            return ResponseEntity.internalServerError()
                    .body("Unable to load complaint image.");
        }
    }

    // ==========================================
    // DELETE COMPLAINT IMAGE - ADMIN
    // ==========================================

    @DeleteMapping("/{complaintId}/images/{imageId}")
    public ResponseEntity<Map<String, Object>> deleteComplaintImage(
            @PathVariable Long complaintId,
            @PathVariable Long imageId) {

        Map<String, Object> response = new LinkedHashMap<>();

        if (complaintId == null || complaintId <= 0
                || imageId == null || imageId <= 0) {

            response.put("message", "Invalid complaint or image ID.");

            return ResponseEntity.badRequest().body(response);
        }

        if (!complaintRepository.existsById(complaintId)) {

            response.put("message", "Complaint not found.");

            return ResponseEntity.notFound().build();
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

            response.put(
                    "message",
                    "Unable to delete complaint image."
            );

            return ResponseEntity.internalServerError().body(response);
        }
    }
}