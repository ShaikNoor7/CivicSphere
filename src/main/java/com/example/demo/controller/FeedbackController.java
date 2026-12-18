package com.example.demo.controller;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.example.demo.entity.Feedback;
import com.example.demo.service.FeedbackService;

@RestController
@RequestMapping("/api/feedback")
public class FeedbackController {

    private final FeedbackService feedbackService;

    public FeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    // ==========================================
    // CITIZEN: SUBMIT FEEDBACK
    // ==========================================

    @PostMapping("/complaint/{complaintId}")
    public ResponseEntity<?> submitFeedback(
            @PathVariable Long complaintId,
            @RequestBody Map<String, Object> request,
            Authentication authentication) {

        try {

            Integer rating = Integer.valueOf(
                    request.get("rating").toString());

            String comments = request.get("comments") == null
                    ? null
                    : request.get("comments").toString();

            Feedback feedback = feedbackService.submitFeedback(
                    complaintId,
                    authentication.getName(),
                    rating,
                    comments);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(convertFeedback(feedback));

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // ==========================================
    // CITIZEN: GET MY FEEDBACK
    // ==========================================

    @GetMapping("/my-feedback")
    public ResponseEntity<?> getMyFeedback(
            Authentication authentication) {

        try {

            List<Feedback> feedbackList =
                    feedbackService.getCitizenFeedback(
                            authentication.getName());

            List<Map<String, Object>> response = new ArrayList<>();

            for (Feedback feedback : feedbackList) {
                response.add(convertFeedback(feedback));
            }

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // ==========================================
    // ADMIN: GET ALL FEEDBACK
    // ==========================================

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/all")
    public ResponseEntity<?> getAllFeedback() {

        try {

            List<Feedback> feedbackList =
                    feedbackService.getAllFeedback();

            List<Map<String, Object>> response = new ArrayList<>();

            for (Feedback feedback : feedbackList) {
                response.add(convertFeedback(feedback));
            }

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // ==========================================
    // CONVERT FEEDBACK INTO RESPONSE
    // ==========================================

    private Map<String, Object> convertFeedback(Feedback feedback) {

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("id", feedback.getId());
        response.put("rating", feedback.getRating());
        response.put("comments", feedback.getComments());
        response.put("createdAt", feedback.getCreatedAt());

        response.put("complaintId",
                feedback.getComplaint().getId());

        response.put("complaintTitle",
                feedback.getComplaint().getTitle());

        response.put("category",
                feedback.getComplaint().getCategory());

        response.put("department",
                feedback.getComplaint().getDepartment());

        response.put("complaintStatus",
                feedback.getComplaint().getStatus());

        response.put("citizenId",
                feedback.getCitizen().getId());

        response.put("citizenName",
                feedback.getCitizen().getFullName());

        response.put("citizenEmail",
                feedback.getCitizen().getEmail());

        return response;
    }
}