package com.example.demo.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.example.demo.entity.Complaint;
import com.example.demo.entity.ComplaintImage;
import com.example.demo.entity.ComplaintStatusHistory;
import com.example.demo.service.ComplaintService;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;

    @Value("${app.upload.dir:uploads/complaints}")
    private String uploadDirectory;

    public ComplaintController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    private static final DateTimeFormatter FORMATTER =
            DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    // ==========================================
    // 1. SUBMIT COMPLAINT WITH IMAGES
    // ==========================================

    @PostMapping(
            value = "/submit",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> submitComplaint(

            @RequestParam("subject") String title,
            @RequestParam("description") String description,
            @RequestParam("category") String category,
            @RequestParam("department") String department,
            @RequestParam("priority") String priority,
            @RequestParam("address") String address,
            @RequestParam("city") String city,
            @RequestParam("pincode") String pincode,
            @RequestParam(value = "landmark", required = false) String landmark,

            @RequestParam(value = "images", required = false)
            List<MultipartFile> images,

            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please login first"));
        }

        try {

            String email = authentication.getName();

            if (isBlank(title) || isBlank(description)
                    || isBlank(category) || isBlank(department)
                    || isBlank(priority) || isBlank(address)
                    || isBlank(city) || isBlank(pincode)) {

                return ResponseEntity.badRequest().body(Map.of(
                        "message",
                        "Please provide all required complaint details"
                ));
            }

            Complaint complaint = complaintService.submitComplaint(
                    email,
                    title,
                    description,
                    category,
                    department,
                    priority,
                    address,
                    city,
                    pincode,
                    landmark,
                    images
            );

            return ResponseEntity.ok(Map.of(
                    "message", "Complaint submitted successfully",
                    "complaintId", complaint.getId(),
                    "status", complaint.getStatus()
            ));

        } catch (RuntimeException e) {

            System.err.println(
                    "========== COMPLAINT SUBMISSION ERROR =========="
            );

            e.printStackTrace();

            System.err.println(
                    "================================================="
            );

            Throwable cause = e;

            while (cause != null) {

                if (cause instanceof IllegalArgumentException) {

                    return ResponseEntity.badRequest()
                            .body(Map.of(
                                    "message",
                                    cause.getMessage() == null
                                            ? "Invalid complaint data."
                                            : cause.getMessage()
                            ));
                }

                cause = cause.getCause();
            }

            return ResponseEntity.internalServerError()
                    .body(Map.of(
                            "message",
                            "Unable to submit complaint. Please check backend logs."
                    ));

        } catch (Exception e) {

            e.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body(Map.of(
                            "message",
                            "Unexpected error while submitting complaint."
                    ));
        }
    }

    // ==========================================
    // 2. GET MY COMPLAINTS
    // ==========================================

    @GetMapping("/my-complaints")
    public ResponseEntity<?> getMyComplaints(
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please login first"));
        }

        List<Complaint> complaints =
                complaintService.getCitizenComplaints(
                        authentication.getName()
                );

        List<Map<String, Object>> result = new ArrayList<>();

        for (Complaint complaint : complaints) {

            Map<String, Object> complaintData = new HashMap<>();

            complaintData.put("id", complaint.getId());
            complaintData.put("title", complaint.getTitle());
            complaintData.put("description", complaint.getDescription());
            complaintData.put("category", complaint.getCategory());
            complaintData.put("department", complaint.getDepartment());
            complaintData.put("priority", complaint.getPriority());
            complaintData.put("address", complaint.getAddress());
            complaintData.put("city", complaint.getCity());
            complaintData.put("pincode", complaint.getPincode());
            complaintData.put("status", complaint.getStatus());

            // Rejection reason
            complaintData.put(
                    "rejectionReason",
                    complaint.getRejectionReason() == null
                            ? ""
                            : complaint.getRejectionReason()
            );

            complaintData.put(
                    "createdAt",
                    complaint.getCreatedAt() == null
                            ? ""
                            : complaint.getCreatedAt().format(FORMATTER)
            );

            result.add(complaintData);
        }

        return ResponseEntity.ok(result);
    }

    // ==========================================
    // 3. TRACK INDIVIDUAL COMPLAINT
    // ==========================================

    @GetMapping("/{id}")
    public ResponseEntity<?> trackComplaint(
            @PathVariable Long id,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please login first"));
        }

        if (id == null || id <= 0) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid complaint ID"));
        }

        try {

            Complaint complaint = complaintService.getComplaintById(
                    id,
                    authentication.getName()
            );

            Map<String, Object> result = new HashMap<>();

            result.put("id", complaint.getId());
            result.put("title", complaint.getTitle());
            result.put("description", complaint.getDescription());
            result.put("category", complaint.getCategory());
            result.put("department", complaint.getDepartment());
            result.put("priority", complaint.getPriority());
            result.put("address", complaint.getAddress());
            result.put("city", complaint.getCity());
            result.put("pincode", complaint.getPincode());
            result.put("landmark", complaint.getLandmark());
            result.put("status", complaint.getStatus());

            // Rejection reason
            result.put(
                    "rejectionReason",
                    complaint.getRejectionReason() == null
                            ? ""
                            : complaint.getRejectionReason()
            );

            result.put(
                    "createdAt",
                    complaint.getCreatedAt() == null
                            ? ""
                            : complaint.getCreatedAt().format(FORMATTER)
            );

            return ResponseEntity.ok(result);

        } catch (RuntimeException e) {

            return ResponseEntity.status(404)
                    .body(Map.of("message", "Complaint not found"));
        }
    }

    // ==========================================
    // 4. GET COMPLAINT IMAGE METADATA
    // ==========================================

    @GetMapping("/{id}/images")
    public ResponseEntity<?> getComplaintImages(
            @PathVariable Long id,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please login first"));
        }

        if (id == null || id <= 0) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid complaint ID"));
        }

        try {

            complaintService.getComplaintById(
                    id,
                    authentication.getName()
            );

            List<Map<String, Object>> images =
                    complaintService.getComplaintImages(id);

            for (Map<String, Object> image : images) {

                Object imageId = image.get("id");

                image.remove("imagePath");

                image.put(
                        "imageUrl",
                        "/api/complaints/" + id
                                + "/images/" + imageId
                );
            }

            return ResponseEntity.ok(images);

        } catch (RuntimeException e) {

            return ResponseEntity.status(404)
                    .body(Map.of("message", "Complaint not found"));
        }
    }

    // ==========================================
    // 5. GET ACTUAL COMPLAINT IMAGE
    // ==========================================

    @GetMapping("/{complaintId}/images/{imageId}")
    public ResponseEntity<?> getComplaintImage(

            @PathVariable Long complaintId,
            @PathVariable Long imageId,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {

            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please login first"));
        }

        if (complaintId <= 0 || imageId <= 0) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid image or complaint ID"));
        }

        try {

            complaintService.getComplaintById(
                    complaintId,
                    authentication.getName()
            );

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

            if (!imagePath.startsWith(uploadRoot)) {

                return ResponseEntity.status(403)
                        .body(Map.of("message", "Invalid image location"));
            }

            if (!Files.exists(imagePath)
                    || !Files.isRegularFile(imagePath)) {

                return ResponseEntity.notFound().build();
            }

            Resource resource = new UrlResource(imagePath.toUri());

            if (!resource.exists() || !resource.isReadable()) {

                return ResponseEntity.notFound().build();
            }

            MediaType contentType;

            String storedContentType = image.getContentType();

            if ("image/jpeg".equalsIgnoreCase(storedContentType)) {
                contentType = MediaType.IMAGE_JPEG;

            } else if ("image/png".equalsIgnoreCase(storedContentType)) {
                contentType = MediaType.IMAGE_PNG;

            } else if ("image/webp".equalsIgnoreCase(storedContentType)) {
                contentType = MediaType.parseMediaType("image/webp");

            } else {

                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Unsupported image type"));
            }

            return ResponseEntity.ok()
                    .contentType(contentType)
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            "inline"
                    )
                    .body(resource);

        } catch (RuntimeException e) {

            return ResponseEntity.status(404)
                    .body(Map.of("message", "Complaint image not found"));

        } catch (IOException e) {

            e.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body(Map.of("message", "Unable to read complaint image"));
        }
    }

    // ==========================================
    // 6. GET COMPLAINT STATUS HISTORY
    // ==========================================

    @GetMapping("/{id}/history")
    public ResponseEntity<?> getComplaintStatusHistory(
            @PathVariable Long id,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please login first"));
        }

        if (id == null || id <= 0) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid complaint ID"));
        }

        try {

            List<ComplaintStatusHistory> history =
                    complaintService.getComplaintStatusHistory(
                            id,
                            authentication.getName()
                    );

            List<Map<String, Object>> result = new ArrayList<>();

            for (ComplaintStatusHistory record : history) {

                Map<String, Object> historyData = new HashMap<>();

                historyData.put("id", record.getId());
                historyData.put("status", record.getStatus());

                historyData.put(
                        "remarks",
                        record.getRemarks() == null
                                ? ""
                                : record.getRemarks()
                );

                historyData.put(
                        "changedAt",
                        record.getChangedAt() == null
                                ? ""
                                : record.getChangedAt().format(FORMATTER)
                );

                result.add(historyData);
            }

            return ResponseEntity.ok(result);

        } catch (RuntimeException e) {

            return ResponseEntity.status(404)
                    .body(Map.of("message", "Complaint not found"));
        }
    }

    // ==========================================
    // 7. ADMIN - UPDATE COMPLAINT STATUS
    // ==========================================

    @PutMapping("/admin/{id}/status")
    public ResponseEntity<?> updateComplaintStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please login first"));
        }

        boolean isAdmin = authentication.getAuthorities()
                .stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch("ROLE_ADMIN"::equals);

        if (!isAdmin) {
            return ResponseEntity.status(403)
                    .body(Map.of(
                            "message",
                            "Access denied! Administrator privileges required."
                    ));
        }

        try {

            String status = request.get("status");

            // Accept either "rejectionReason" or existing "remarks".
            String remarks = request.get("rejectionReason");

            if (remarks == null || remarks.isBlank()) {
                remarks = request.get("remarks");
            }

            Complaint complaint =
                    complaintService.updateComplaintStatus(
                            id,
                            status,
                            remarks
                    );

            Map<String, Object> response = new HashMap<>();

            response.put(
                    "message",
                    "Complaint status updated successfully"
            );

            response.put("complaintId", complaint.getId());
            response.put("status", complaint.getStatus());
            response.put("updatedBy", authentication.getName());

            response.put(
                    "rejectionReason",
                    complaint.getRejectionReason() == null
                            ? ""
                            : complaint.getRejectionReason()
            );

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (RuntimeException e) {

            return ResponseEntity.status(404)
                    .body(Map.of("message", "Complaint not found"));
        }
    }

    // ==========================================
    // 8. CHECK EMPTY VALUES
    // ==========================================

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}