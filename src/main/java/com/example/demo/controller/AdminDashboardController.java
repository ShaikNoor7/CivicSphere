package com.example.demo.controller;

import java.time.Year;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.service.ComplaintService;

@RestController
@RequestMapping("/api/admin/dashboard")
public class AdminDashboardController {

    private final ComplaintService complaintService;

    public AdminDashboardController(ComplaintService complaintService) {

        this.complaintService = complaintService;
    }

    // ==========================================
    // DASHBOARD SUMMARY STATISTICS
    // ==========================================

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getDashboardStatistics() {

        Map<String, Object> statistics = new LinkedHashMap<>();

        statistics.put("totalComplaints",
                complaintService.getAdminTotalComplaints());

        statistics.put("pendingComplaints",
                complaintService.getAdminPendingComplaints());

        statistics.put("inProgressComplaints",
                complaintService.getAdminInProgressComplaints());

        statistics.put("resolvedComplaints",
                complaintService.getAdminResolvedComplaints());

        statistics.put("rejectedComplaints",
                complaintService.getAdminRejectedComplaints());

        statistics.put("resolvedComplaintsFromHistory",
                complaintService.getResolvedComplaintsFromHistory());

        return ResponseEntity.ok(statistics);
    }

    // ==========================================
    // MONTHLY COMPLAINT ANALYTICS
    // ==========================================

    @GetMapping("/monthly-complaints")
    public ResponseEntity<List<Map<String, Object>>> getMonthlyComplaints(
            @RequestParam(required = false) Integer year) {

        int selectedYear = (year == null)
                ? Year.now().getValue()
                : year;

        if (selectedYear < 2000 ||
                selectedYear > Year.now().getValue()) {

            return ResponseEntity.badRequest().build();
        }

        List<Map<String, Object>> monthlyData =
                complaintService.getMonthlyComplaintCounts(selectedYear);

        return ResponseEntity.ok(monthlyData);
    }

    // ==========================================
    // DEPARTMENT-WISE COMPLAINT ANALYTICS
    // ==========================================

    @GetMapping("/department-complaints")
    public ResponseEntity<List<Map<String, Object>>> getDepartmentComplaints() {

        List<Map<String, Object>> departmentData =
                complaintService.getDepartmentComplaintCounts();

        return ResponseEntity.ok(departmentData);
    }

    // ==========================================
    // STATUS-WISE COMPLAINT ANALYTICS
    // ==========================================

    @GetMapping("/status-complaints")
    public ResponseEntity<List<Map<String, Object>>> getStatusComplaints() {

        List<Map<String, Object>> statusData =
                complaintService.getStatusComplaintAnalytics();

        return ResponseEntity.ok(statusData);
    }

    // ==========================================
    // PRIORITY-WISE COMPLAINT ANALYTICS
    // ==========================================

    @GetMapping("/priority-complaints")
    public ResponseEntity<List<Map<String, Object>>> getPriorityComplaints() {

        List<Map<String, Object>> priorityData =
                complaintService.getPriorityComplaintAnalytics();

        return ResponseEntity.ok(priorityData);
    }

    // ==========================================
    // AVERAGE RESOLUTION TIME
    // ==========================================

    @GetMapping("/resolution-time")
    public ResponseEntity<Map<String, Object>> getResolutionTime() {

        Map<String, Object> resolutionData =
                complaintService.getAverageResolutionTime();

        return ResponseEntity.ok(resolutionData);
    }

    // ==========================================
    // DEPARTMENT-WISE RESOLUTION PERFORMANCE
    // ==========================================

    @GetMapping("/department-resolution-time")
    public ResponseEntity<List<Map<String, Object>>> getDepartmentResolutionTime() {

        List<Map<String, Object>> departmentData =
                complaintService.getDepartmentAverageResolutionTime();

        return ResponseEntity.ok(departmentData);
    }

    // ==========================================
    // RECENT COMPLAINTS
    // ==========================================

    @GetMapping("/recent-complaints")
    public ResponseEntity<?> getRecentComplaints() {

        return ResponseEntity.ok(
                complaintService.getRecentComplaints()
        );
    }
}