package com.example.demo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.demo.entity.Notification;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // Get all notifications of a citizen
    List<Notification> findByCitizenEmailOrderByCreatedAtDesc(String email);

    // Count unread notifications
    long countByCitizenEmailAndIsReadFalse(String email);

    // Get unread notifications
    List<Notification> findByCitizenEmailAndIsReadFalseOrderByCreatedAtDesc(String email);

    // Find a notification belonging to a particular citizen
    java.util.Optional<Notification> findByIdAndCitizenEmail(Long id, String email);

}