package com.example.demo.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import com.example.demo.dto.RegistrationRequest;
import com.example.demo.service.CitizenService;

@RestController
@RequestMapping("/api/citizens")
public class RegistrationController {

    private final CitizenService citizenService;

    public RegistrationController(CitizenService citizenService) {
        this.citizenService = citizenService;
    }

    @PostMapping("/register")
    public ResponseEntity<String> register(
            @Valid @RequestBody RegistrationRequest request) {

        try {
            String result = citizenService.registerCitizen(request);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}