package com.example.demo.service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.example.demo.entity.Citizen;
import com.example.demo.entity.Complaint;
import com.example.demo.entity.ComplaintImage;
import com.example.demo.entity.ComplaintStatusHistory;
import com.example.demo.entity.Department;

import com.example.demo.repository.CitizenRepository;
import com.example.demo.repository.ComplaintImageRepository;
import com.example.demo.repository.ComplaintRepository;
import com.example.demo.repository.ComplaintStatusHistoryRepository;
import com.example.demo.repository.DepartmentRepository;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final CitizenRepository citizenRepository;
    private final ComplaintStatusHistoryRepository historyRepository;
    private final ComplaintImageRepository complaintImageRepository;
    private final ComplaintImageStorageService imageStorageService;
    private final NotificationService notificationService;
    private final DepartmentRepository departmentRepository;

    public ComplaintService(
            ComplaintRepository complaintRepository,
            CitizenRepository citizenRepository,
            ComplaintStatusHistoryRepository historyRepository,
            ComplaintImageRepository complaintImageRepository,
            ComplaintImageStorageService imageStorageService,
            NotificationService notificationService,
            DepartmentRepository departmentRepository) {

        this.complaintRepository = complaintRepository;
        this.citizenRepository = citizenRepository;
        this.historyRepository = historyRepository;
        this.complaintImageRepository = complaintImageRepository;
        this.imageStorageService = imageStorageService;
        this.notificationService = notificationService;
        this.departmentRepository = departmentRepository;
    }

    // ==========================================
    // SUBMIT COMPLAINT
    // ==========================================

    @Transactional
    public Complaint submitComplaint(
            String email,
            String title,
            String description,
            String category,
            String department,
            String priority,
            String address,
            String city,
            String pincode,
            String landmark) {

        return submitComplaint(
                email, title, description, category,
                department, priority, address, city,
                pincode, landmark, null
        );
    }

    // ==========================================
    // SUBMIT COMPLAINT WITH IMAGES
    // ==========================================

    @Transactional
    public Complaint submitComplaint(
            String email,
            String title,
            String description,
            String category,
            String department,
            String priority,
            String address,
            String city,
            String pincode,
            String landmark,
            List<MultipartFile> images) {

        Citizen citizen = citizenRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("Citizen not found."));

        Complaint complaint = new Complaint();

        complaint.setTitle(title);
        complaint.setDescription(description);
        complaint.setCategory(category);
        complaint.setDepartment(department);
        complaint.setPriority(priority);
        complaint.setAddress(address);
        complaint.setCity(city);
        complaint.setPincode(pincode);
        complaint.setLandmark(landmark);
        complaint.setStatus("PENDING");
        complaint.setRejectionReason(null);
        complaint.setCitizen(citizen);

        Complaint savedComplaint = complaintRepository.save(complaint);

        List<ComplaintImageStorageService.StoredImage> uploadedImages =
                new ArrayList<>();

        // ==========================================
        // STORE COMPLAINT IMAGES IN CLOUDINARY
        // ==========================================

        if (images != null && !images.isEmpty()) {

            try {

                uploadedImages = imageStorageService.storeImages(images);

                int imageIndex = 0;

                for (MultipartFile image : images) {

                    if (image == null || image.isEmpty()) {
                        continue;
                    }

                    if (imageIndex >= uploadedImages.size()) {
                        throw new IOException(
                                "Image storage result is incomplete.");
                    }

                    ComplaintImageStorageService.StoredImage storedImage =
                            uploadedImages.get(imageIndex++);

                    ComplaintImage complaintImage =
                            new ComplaintImage();

                    // Cloudinary secure URL
                    complaintImage.setImagePath(
                            storedImage.getImageUrl());

                    // Cloudinary public ID
                    complaintImage.setPublicId(
                            storedImage.getPublicId());

                    complaintImage.setOriginalFileName(
                            image.getOriginalFilename());

                    complaintImage.setContentType(
                            image.getContentType());

                    complaintImage.setComplaint(savedComplaint);

                    complaintImageRepository.save(complaintImage);
                }

            } catch (IOException | RuntimeException exception) {

                // Clean up uploaded Cloudinary images
                for (ComplaintImageStorageService.StoredImage storedImage
                        : uploadedImages) {

                    try {
                        imageStorageService.deleteImage(
                                storedImage.getPublicId());

                    } catch (IOException cleanupException) {
                        exception.addSuppressed(cleanupException);
                    }
                }

                throw new RuntimeException(
                        "Unable to upload complaint images: "
                                + exception.getMessage(),
                        exception);
            }
        }

        // ==========================================
        // SAVE INITIAL STATUS HISTORY
        // ==========================================

        ComplaintStatusHistory history =
                new ComplaintStatusHistory();

        history.setStatus("PENDING");
        history.setRemarks("Complaint submitted successfully.");
        history.setComplaint(savedComplaint);

        historyRepository.save(history);

        // ==========================================
        // SUBMISSION NOTIFICATION
        // ==========================================

        notificationService.createNotification(
                citizen,
                savedComplaint,
                "Your complaint #"
                        + savedComplaint.getId()
                        + " has been submitted successfully.",
                "COMPLAINT_SUBMITTED"
        );

        return savedComplaint;
    }

    // ==========================================
    // GET COMPLAINT IMAGES
    // ==========================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getComplaintImages(
            Long complaintId) {

        List<ComplaintImage> images =
                complaintImageRepository.findByComplaintId(complaintId);

        List<Map<String, Object>> result = new ArrayList<>();

        for (ComplaintImage image : images) {

            Map<String, Object> imageData = new LinkedHashMap<>();

            imageData.put("id", image.getId());

            // Cloudinary secure URL
            imageData.put("imagePath", image.getImagePath());

            imageData.put("originalFileName",
                    image.getOriginalFileName());

            imageData.put("contentType",
                    image.getContentType());

            imageData.put("uploadedAt",
                    image.getUploadedAt());

            result.add(imageData);
        }

        return result;
    }

    // ==========================================
    // GET SINGLE COMPLAINT IMAGE
    // ==========================================

    @Transactional(readOnly = true)
    public ComplaintImage getComplaintImage(
            Long complaintId,
            Long imageId) {

        return complaintImageRepository
                .findByIdAndComplaintId(imageId, complaintId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Complaint image not found."));
    }

    // ==========================================
    // DELETE COMPLAINT IMAGE (ADMIN)
    // ==========================================

    @Transactional
    public void deleteComplaintImage(
            Long complaintId,
            Long imageId) {

        if (complaintId == null || complaintId <= 0 ||
                imageId == null || imageId <= 0) {

            throw new IllegalArgumentException(
                    "Invalid complaint or image ID.");
        }

        ComplaintImage image = complaintImageRepository
                .findByIdAndComplaintId(imageId, complaintId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Complaint image not found."));

        String publicId = image.getPublicId();

        if (publicId == null || publicId.isBlank()) {
            throw new IllegalStateException(
                    "This image does not have a Cloudinary public ID. "
                    + "It may be an older locally stored image.");
        }

        try {

            imageStorageService.deleteImage(publicId);

            complaintImageRepository.delete(image);

        } catch (IOException exception) {

            throw new RuntimeException(
                    "Unable to delete complaint image: "
                            + exception.getMessage(),
                    exception);
        }
    }

    // ==========================================
    // GET CITIZEN COMPLAINTS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Complaint> getCitizenComplaints(String email) {

        return complaintRepository.findByCitizenEmail(email);
    }

    // ==========================================
    // GET SINGLE COMPLAINT
    // ==========================================

    @Transactional(readOnly = true)
    public Complaint getComplaintById(Long id, String email) {

        return complaintRepository.findByIdAndCitizenEmail(id, email)
                .orElseThrow(() ->
                        new RuntimeException("Complaint not found."));
    }

    // ==========================================
    // GET COMPLAINT STATUS HISTORY
    // ==========================================

    @Transactional(readOnly = true)
    public List<ComplaintStatusHistory> getComplaintStatusHistory(
            Long complaintId,
            String email) {

        Complaint complaint = getComplaintById(complaintId, email);

        return historyRepository
                .findByComplaintIdOrderByChangedAtAsc(
                        complaint.getId()
                );
    }

    // ==========================================
    // UPDATE COMPLAINT STATUS
    // ==========================================

    @Transactional
    public Complaint updateComplaintStatus(
            Long complaintId,
            String newStatus,
            String remarks) {

        if (complaintId == null || complaintId <= 0) {
            throw new IllegalArgumentException(
                    "Invalid complaint ID.");
        }

        if (newStatus == null || newStatus.trim().isEmpty()) {
            throw new IllegalArgumentException(
                    "Status is required.");
        }

        newStatus = newStatus.trim().toUpperCase();

        if (!List.of(
                "PENDING",
                "IN_PROGRESS",
                "RESOLVED",
                "REJECTED"
        ).contains(newStatus)) {

            throw new IllegalArgumentException(
                    "Invalid complaint status.");
        }

        String finalRemarks = remarks == null
                ? ""
                : remarks.trim();

        if (finalRemarks.length() > 1000) {
            throw new IllegalArgumentException(
                    "Remarks cannot exceed 1000 characters.");
        }

        // Rejection reason is mandatory
        if ("REJECTED".equals(newStatus)
                && finalRemarks.isEmpty()) {

            throw new IllegalArgumentException(
                    "Rejection reason is required.");
        }

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() ->
                        new RuntimeException("Complaint not found."));

        if (newStatus.equals(complaint.getStatus())) {
            throw new IllegalArgumentException(
                    "Complaint already has this status.");
        }

        // Update status
        complaint.setStatus(newStatus);

        // Store or clear rejection reason
        if ("REJECTED".equals(newStatus)) {

            complaint.setRejectionReason(finalRemarks);

        } else {

            complaint.setRejectionReason(null);
        }

        Complaint updatedComplaint =
                complaintRepository.save(complaint);

        // Save status history
        ComplaintStatusHistory history =
                new ComplaintStatusHistory();

        history.setStatus(newStatus);
        history.setRemarks(finalRemarks);
        history.setComplaint(updatedComplaint);

        historyRepository.save(history);

        // Create notification
        String displayStatus = newStatus.replace("_", " ");

        String notificationMessage =
                "The status of your complaint #"
                        + updatedComplaint.getId()
                        + " has been updated to "
                        + displayStatus + ".";

        if ("REJECTED".equals(newStatus)) {

            notificationMessage +=
                    " Reason: " + finalRemarks;
        }

        notificationService.createNotification(
                updatedComplaint.getCitizen(),
                updatedComplaint,
                notificationMessage,
                "STATUS_UPDATE"
        );

        return updatedComplaint;
    }

    // ==========================================
    // UPDATE COMPLAINT DEPARTMENT
    // ==========================================

    @Transactional
    public Complaint updateComplaintDepartment(
            Long complaintId,
            String department) {

        if (complaintId == null || complaintId <= 0) {
            throw new IllegalArgumentException(
                    "Invalid complaint ID.");
        }

        if (department == null || department.trim().isEmpty()) {
            throw new IllegalArgumentException(
                    "Department is required.");
        }

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() ->
                        new RuntimeException("Complaint not found."));

        String newDepartment = department.trim();

        Department departmentEntity = departmentRepository
                .findByNameIgnoreCase(newDepartment)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Selected department does not exist."));

        if (!departmentEntity.isActive()) {
            throw new IllegalArgumentException(
                    "Cannot assign a complaint to an inactive department.");
        }

        String oldDepartment = complaint.getDepartment();

        if (newDepartment.equalsIgnoreCase(
                oldDepartment == null ? "" : oldDepartment.trim())) {

            return complaint;
        }

        complaint.setDepartment(departmentEntity.getName());

        Complaint updatedComplaint =
                complaintRepository.save(complaint);

        notificationService.createNotification(
                updatedComplaint.getCitizen(),
                updatedComplaint,
                "Your complaint #"
                        + updatedComplaint.getId()
                        + " has been assigned to "
                        + departmentEntity.getName() + ".",
                "ASSIGNMENT"
        );

        return updatedComplaint;
    }

    // ==========================================
    // CITIZEN STATISTICS
    // ==========================================

    @Transactional(readOnly = true)
    public long getTotalComplaints(String email) {

        return complaintRepository.countByCitizenEmail(email);
    }

    @Transactional(readOnly = true)
    public long getPendingComplaints(String email) {

        return complaintRepository
                .countByCitizenEmailAndStatus(email, "PENDING");
    }

    @Transactional(readOnly = true)
    public long getInProgressComplaints(String email) {

        return complaintRepository
                .countByCitizenEmailAndStatus(email, "IN_PROGRESS");
    }

    @Transactional(readOnly = true)
    public long getResolvedComplaints(String email) {

        return complaintRepository
                .countByCitizenEmailAndStatus(email, "RESOLVED");
    }

    // ==========================================
    // ADMIN STATISTICS
    // ==========================================

    @Transactional(readOnly = true)
    public long getAdminTotalComplaints() {

        return complaintRepository.count();
    }

    @Transactional(readOnly = true)
    public long getAdminPendingComplaints() {

        return complaintRepository.countByStatus("PENDING");
    }

    @Transactional(readOnly = true)
    public long getAdminInProgressComplaints() {

        return complaintRepository.countByStatus("IN_PROGRESS");
    }

    @Transactional(readOnly = true)
    public long getAdminResolvedComplaints() {

        return complaintRepository.countByStatus("RESOLVED");
    }

    // ==========================================
    // ADMIN REJECTED COMPLAINTS
    // ==========================================

    @Transactional(readOnly = true)
    public long getAdminRejectedComplaints() {

        return complaintRepository.countByStatus("REJECTED");
    }

    // ==========================================
    // RECENT COMPLAINTS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Complaint> getRecentComplaints() {

        return complaintRepository.findTop5ByOrderByCreatedAtDesc();
    }

    // ==========================================
    // MONTHLY COMPLAINT ANALYTICS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMonthlyComplaintCounts(
            int year) {

        String[] months = {
                "January", "February", "March",
                "April", "May", "June",
                "July", "August", "September",
                "October", "November", "December"
        };

        long[] monthlyCounts = new long[12];

        List<Object[]> results =
                complaintRepository.getMonthlyComplaintCounts(year);

        for (Object[] row : results) {

            int monthNumber = ((Number) row[0]).intValue();
            long count = ((Number) row[1]).longValue();

            if (monthNumber >= 1 && monthNumber <= 12) {
                monthlyCounts[monthNumber - 1] = count;
            }
        }

        List<Map<String, Object>> monthlyStats = new ArrayList<>();

        for (int i = 0; i < 12; i++) {

            Map<String, Object> month = new LinkedHashMap<>();

            month.put("month", months[i]);
            month.put("monthNumber", i + 1);
            month.put("count", monthlyCounts[i]);

            monthlyStats.add(month);
        }

        return monthlyStats;
    }

    // ==========================================
    // DEPARTMENT-WISE COMPLAINT ANALYTICS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getDepartmentComplaintCounts() {

        List<Object[]> results =
                complaintRepository.getDepartmentComplaintCounts();

        List<Map<String, Object>> departmentStats = new ArrayList<>();

        for (Object[] row : results) {

            Map<String, Object> department = new LinkedHashMap<>();

            String departmentName = row[0] != null
                    ? row[0].toString()
                    : "Unassigned";

            long complaintCount = ((Number) row[1]).longValue();

            department.put("department", departmentName);
            department.put("complaintCount", complaintCount);

            departmentStats.add(department);
        }

        return departmentStats;
    }

    // ==========================================
    // STATUS-WISE COMPLAINT ANALYTICS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getStatusComplaintAnalytics() {

        List<Object[]> results =
                complaintRepository.getStatusComplaintCounts();

        List<Map<String, Object>> statistics = new ArrayList<>();

        for (Object[] row : results) {

            Map<String, Object> data = new LinkedHashMap<>();

            data.put("status",
                    row[0] != null ? row[0].toString() : "Unknown");

            data.put("complaintCount",
                    ((Number) row[1]).longValue());

            statistics.add(data);
        }

        return statistics;
    }

    // ==========================================
    // PRIORITY-WISE COMPLAINT ANALYTICS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPriorityComplaintAnalytics() {

        List<Object[]> results =
                complaintRepository.getPriorityComplaintCounts();

        List<Map<String, Object>> statistics = new ArrayList<>();

        for (Object[] row : results) {

            Map<String, Object> data = new LinkedHashMap<>();

            data.put("priority",
                    row[0] != null ? row[0].toString() : "Unknown");

            data.put("complaintCount",
                    ((Number) row[1]).longValue());

            statistics.add(data);
        }

        return statistics;
    }

    // ==========================================
    // AVERAGE COMPLAINT RESOLUTION TIME
    // ==========================================

    @Transactional(readOnly = true)
    public Map<String, Object> getAverageResolutionTime() {

        Double averageSeconds =
                historyRepository.getAverageResolutionTimeInSeconds();

        double seconds = averageSeconds == null
                ? 0.0
                : averageSeconds;

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("averageResolutionTimeSeconds", seconds);
        result.put("averageResolutionTimeHours", seconds / 3600.0);
        result.put("averageResolutionTimeDays", seconds / 86400.0);

        return result;
    }

    // ==========================================
    // RESOLVED COMPLAINTS FROM STATUS HISTORY
    // ==========================================

    @Transactional(readOnly = true)
    public long getResolvedComplaintsFromHistory() {

        return historyRepository.countResolvedComplaintsFromHistory();
    }

    // ==========================================
    // DEPARTMENT-WISE AVERAGE RESOLUTION TIME
    // ==========================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getDepartmentAverageResolutionTime() {

        List<Object[]> results =
                historyRepository.getDepartmentAverageResolutionTime();

        List<Map<String, Object>> statistics = new ArrayList<>();

        for (Object[] row : results) {

            Map<String, Object> data = new LinkedHashMap<>();

            String department = row[0] != null
                    ? row[0].toString()
                    : "Unassigned";

            double averageSeconds = row[1] == null
                    ? 0.0
                    : ((Number) row[1]).doubleValue();

            data.put("department", department);
            data.put("averageResolutionTimeSeconds", averageSeconds);
            data.put("averageResolutionTimeHours", averageSeconds / 3600.0);
            data.put("averageResolutionTimeDays", averageSeconds / 86400.0);

            statistics.add(data);
        }

        return statistics;
    }
}