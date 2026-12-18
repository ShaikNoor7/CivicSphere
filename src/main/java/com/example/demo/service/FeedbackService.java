package com.example.demo.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.entity.Citizen;
import com.example.demo.entity.Complaint;
import com.example.demo.entity.Feedback;
import com.example.demo.repository.CitizenRepository;
import com.example.demo.repository.ComplaintRepository;
import com.example.demo.repository.FeedbackRepository;

@Service
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final ComplaintRepository complaintRepository;
    private final CitizenRepository citizenRepository;

    public FeedbackService(
            FeedbackRepository feedbackRepository,
            ComplaintRepository complaintRepository,
            CitizenRepository citizenRepository) {

        this.feedbackRepository = feedbackRepository;
        this.complaintRepository = complaintRepository;
        this.citizenRepository = citizenRepository;
    }

    // Submit feedback for a resolved complaint
    @Transactional
    public Feedback submitFeedback(
            Long complaintId,
            String citizenEmail,
            Integer rating,
            String comments) {

        // Validate rating
        if (rating == null || rating < 1 || rating > 5) {
            throw new IllegalArgumentException(
                    "Rating must be between 1 and 5.");
        }

        // Validate comments
        if (comments != null && comments.length() > 1000) {
            throw new IllegalArgumentException(
                    "Comments cannot exceed 1000 characters.");
        }

        // Find citizen
        Citizen citizen = citizenRepository.findByEmail(citizenEmail)
                .orElseThrow(() ->
                        new RuntimeException("Citizen not found."));

        // Find complaint
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() ->
                        new RuntimeException("Complaint not found."));

        // Verify complaint ownership
        if (complaint.getCitizen() == null
                || !complaint.getCitizen().getId().equals(citizen.getId())) {

            throw new RuntimeException(
                    "You are not authorized to provide feedback for this complaint.");
        }

        // Only resolved complaints can receive feedback
        if (!"RESOLVED".equalsIgnoreCase(complaint.getStatus())) {
            throw new IllegalArgumentException(
                    "Feedback can only be submitted for resolved complaints.");
        }

        // Prevent duplicate feedback
        if (feedbackRepository.existsByComplaintId(complaintId)) {
            throw new IllegalArgumentException(
                    "Feedback has already been submitted for this complaint.");
        }

        // Create feedback
        Feedback feedback = new Feedback();

        feedback.setComplaint(complaint);
        feedback.setCitizen(citizen);
        feedback.setRating(rating);
        feedback.setComments(
                comments == null || comments.isBlank()
                        ? null
                        : comments.trim());

        return feedbackRepository.save(feedback);
    }

    // Get feedback submitted by a citizen
    @Transactional(readOnly = true)
    public List<Feedback> getCitizenFeedback(String citizenEmail) {

        Citizen citizen = citizenRepository.findByEmail(citizenEmail)
                .orElseThrow(() ->
                        new RuntimeException("Citizen not found."));

        return feedbackRepository.findByCitizenIdOrderByCreatedAtDesc(
                citizen.getId());
    }

    // Get feedback for a particular complaint
    @Transactional(readOnly = true)
    public Feedback getFeedbackByComplaint(Long complaintId) {

        return feedbackRepository.findByComplaintId(complaintId)
                .orElseThrow(() ->
                        new RuntimeException("Feedback not found."));
    }

    // Get all feedback for admin
    @Transactional(readOnly = true)
    public List<Feedback> getAllFeedback() {

        return feedbackRepository.findAllByOrderByCreatedAtDesc();
    }
}