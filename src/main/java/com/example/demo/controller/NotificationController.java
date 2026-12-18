package com.example.demo.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.example.demo.service.NotificationService;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(
            NotificationService notificationService) {

        this.notificationService = notificationService;
    }

    // =====================================
    // GET ALL NOTIFICATIONS
    // =====================================

    @GetMapping
    public ResponseEntity<?> getAllNotifications(
            Authentication authentication) {

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                "anonymousUser".equals(authentication.getName())) {

            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please log in."));
        }

        return ResponseEntity.ok(
                notificationService.getCitizenNotifications(
                        authentication.getName()
                )
        );
    }

    // =====================================
    // GET UNREAD NOTIFICATION COUNT
    // =====================================

    @GetMapping("/unread-count")
    public ResponseEntity<?> getUnreadCount(
            Authentication authentication) {

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                "anonymousUser".equals(authentication.getName())) {

            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please log in."));
        }

        long count = notificationService.getUnreadCount(
                authentication.getName()
        );

        return ResponseEntity.ok(
                Map.of("unreadCount", count)
        );
    }

    // =====================================
    // GET UNREAD NOTIFICATIONS
    // =====================================

    @GetMapping("/unread")
    public ResponseEntity<?> getUnreadNotifications(
            Authentication authentication) {

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                "anonymousUser".equals(authentication.getName())) {

            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please log in."));
        }

        return ResponseEntity.ok(
                notificationService.getUnreadNotifications(
                        authentication.getName()
                )
        );
    }

    // =====================================
    // MARK ONE NOTIFICATION AS READ
    // =====================================

    @PutMapping("/{id}/read")
    public ResponseEntity<?> markAsRead(
            @PathVariable Long id,
            Authentication authentication) {

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                "anonymousUser".equals(authentication.getName())) {

            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please log in."));
        }

        try {

            String message = notificationService.markAsRead(
                    id,
                    authentication.getName()
            );

            return ResponseEntity.ok(
                    Map.of("message", message)
            );

        } catch (IllegalArgumentException e) {

            return ResponseEntity.status(404)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // =====================================
    // MARK ALL NOTIFICATIONS AS READ
    // =====================================

    @PutMapping("/read-all")
    public ResponseEntity<?> markAllAsRead(
            Authentication authentication) {

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                "anonymousUser".equals(authentication.getName())) {

            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please log in."));
        }

        String message = notificationService.markAllAsRead(
                authentication.getName()
        );

        return ResponseEntity.ok(
                Map.of("message", message)
        );
    }
}