package com.example.demo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.demo.entity.Feedback;

@Repository
public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    // Check whether feedback already exists for a complaint
    boolean existsByComplaintId(Long complaintId);

    // Find feedback using complaint ID
    Optional<Feedback> findByComplaintId(Long complaintId);

    // Get all feedback submitted by a particular citizen
    List<Feedback> findByCitizenIdOrderByCreatedAtDesc(Long citizenId);

    // Get all feedback for admin management
    List<Feedback> findAllByOrderByCreatedAtDesc();

}