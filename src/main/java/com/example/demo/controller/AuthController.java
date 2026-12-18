package com.example.demo.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.example.demo.dto.ProfileUpdateRequest;
import com.example.demo.service.CitizenService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final CitizenService citizenService;

    public AuthController(CitizenService citizenService) {
        this.citizenService = citizenService;
    }

    // =====================================
    // CHECK AUTHENTICATION STATUS
    // =====================================

    @GetMapping("/status")
    public ResponseEntity<?> checkAuthentication(
            Authentication authentication) {

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                "anonymousUser".equals(authentication.getName())) {

            return ResponseEntity.status(401)
                    .body(Map.of(
                            "authenticated", false,
                            "message", "User is not logged in"
                    ));
        }

        return ResponseEntity.ok(
                Map.of(
                        "authenticated", true,
                        "email", authentication.getName(),
                        "role", authentication.getAuthorities()
                                .iterator().next().getAuthority()
                )
        );
    }

    // =====================================
    // GET CITIZEN PROFILE
    // =====================================

    @GetMapping("/profile")
    public ResponseEntity<?> getCitizenProfile(
            Authentication authentication) {

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                "anonymousUser".equals(authentication.getName())) {

            return ResponseEntity.status(401)
                    .body(Map.of(
                            "authenticated", false,
                            "message", "User is not logged in"
                    ));
        }

        try {

            Map<String, String> profile =
                    citizenService.getCitizenProfile(
                            authentication.getName()
                    );

            return ResponseEntity.ok(profile);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.status(404)
                    .body(Map.of(
                            "message", e.getMessage()
                    ));
        }
    }

    // =====================================
    // UPDATE CITIZEN PROFILE
    // =====================================

    @PutMapping("/profile")
    public ResponseEntity<?> updateCitizenProfile(
            @RequestBody ProfileUpdateRequest request,
            Authentication authentication) {

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                "anonymousUser".equals(authentication.getName())) {

            return ResponseEntity.status(401)
                    .body(Map.of(
                            "message", "Please log in to update your profile."
                    ));
        }

        try {

            // Get the email from the authenticated session.
            // Never accept the email from the frontend.

            String email = authentication.getName();

            // Update the logged-in citizen's information.

            String message =
                    citizenService.updateCitizenProfile(email, request);

            // Fetch the updated profile from MySQL.

            Map<String, String> updatedProfile =
                    citizenService.getCitizenProfile(email);

            return ResponseEntity.ok(
                    Map.of(
                            "message", message,
                            "profile", updatedProfile
                    )
            );

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message", e.getMessage()
                    ));
        }
    }
}