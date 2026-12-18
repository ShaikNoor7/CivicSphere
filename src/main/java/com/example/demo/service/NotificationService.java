package com.example.demo.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.entity.Citizen;
import com.example.demo.entity.Complaint;
import com.example.demo.entity.Notification;
import com.example.demo.repository.NotificationRepository;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(
            NotificationRepository notificationRepository) {

        this.notificationRepository = notificationRepository;
    }

    // =====================================
    // CREATE NOTIFICATION
    // =====================================

    public Notification createNotification(
            Citizen citizen,
            Complaint complaint,
            String message,
            String type) {

        Notification notification = new Notification();

        notification.setCitizen(citizen);

        notification.setComplaint(complaint);

        notification.setMessage(message);

        notification.setType(type);

        notification.setRead(false);

        return notificationRepository.save(notification);
    }

    // =====================================
    // GET ALL CITIZEN NOTIFICATIONS
    // =====================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getCitizenNotifications(
            String email) {

        List<Notification> notifications =
                notificationRepository
                        .findByCitizenEmailOrderByCreatedAtDesc(email);

        List<Map<String, Object>> result = new ArrayList<>();

        for (Notification notification : notifications) {

            Map<String, Object> data = new LinkedHashMap<>();

            data.put("id", notification.getId());

            data.put("message", notification.getMessage());

            data.put("type", notification.getType());

            data.put("read", notification.isRead());

            data.put("createdAt", notification.getCreatedAt());

            data.put(
                    "complaintId",
                    notification.getComplaint() != null
                            ? notification.getComplaint().getId()
                            : null
            );

            result.add(data);
        }

        return result;
    }

    // =====================================
    // GET UNREAD NOTIFICATION COUNT
    // =====================================

    public long getUnreadCount(String email) {

        return notificationRepository
                .countByCitizenEmailAndIsReadFalse(email);
    }

    // =====================================
    // GET UNREAD NOTIFICATIONS
    // =====================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getUnreadNotifications(
            String email) {

        List<Notification> notifications =
                notificationRepository
                        .findByCitizenEmailAndIsReadFalseOrderByCreatedAtDesc(email);

        List<Map<String, Object>> result = new ArrayList<>();

        for (Notification notification : notifications) {

            Map<String, Object> data = new LinkedHashMap<>();

            data.put("id", notification.getId());

            data.put("message", notification.getMessage());

            data.put("type", notification.getType());

            data.put("read", notification.isRead());

            data.put("createdAt", notification.getCreatedAt());

            data.put(
                    "complaintId",
                    notification.getComplaint() != null
                            ? notification.getComplaint().getId()
                            : null
            );

            result.add(data);
        }

        return result;
    }

    // =====================================
    // MARK NOTIFICATION AS READ
    // =====================================

    @Transactional
    public String markAsRead(Long notificationId, String email) {

        Notification notification =
                notificationRepository
                        .findByIdAndCitizenEmail(notificationId, email)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Notification not found!"
                                )
                        );

        notification.setRead(true);

        notificationRepository.save(notification);

        return "Notification marked as read!";
    }

    // =====================================
    // MARK ALL NOTIFICATIONS AS READ
    // =====================================

    @Transactional
    public String markAllAsRead(String email) {

        List<Notification> notifications =
                notificationRepository
                        .findByCitizenEmailAndIsReadFalseOrderByCreatedAtDesc(email);

        for (Notification notification : notifications) {

            notification.setRead(true);

        }

        notificationRepository.saveAll(notifications);

        return "All notifications marked as read!";
    }
}