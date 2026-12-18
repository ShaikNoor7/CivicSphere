
package com.example.demo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

import com.example.demo.dto.LoginRequest;
import com.example.demo.entity.Citizen;
import com.example.demo.repository.CitizenRepository;
import com.example.demo.service.CitizenService;

@RestController
@RequestMapping("/api/citizens")
public class LoginController {

    private final CitizenService citizenService;
    private final CitizenRepository citizenRepository;

    private final HttpSessionSecurityContextRepository securityContextRepository =
            new HttpSessionSecurityContextRepository();

    public LoginController(
            CitizenService citizenService,
            CitizenRepository citizenRepository) {

        this.citizenService = citizenService;
        this.citizenRepository = citizenRepository;
    }

    @PostMapping("/login")
    public ResponseEntity<String> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {

        try {

            // Step 1: Verify credentials
            citizenService.loginCitizen(request);

            // Step 2: Retrieve citizen from database
            Citizen citizen = citizenRepository.findByEmail(request.getEmail())
                    .orElseThrow(() ->
                            new IllegalArgumentException(
                                    "Citizen account not found!"));

            // Step 3: Retrieve actual role
            String role = citizen.getRole();

            // Step 4: Create authenticated user
            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            citizen.getEmail(),
                            null,
                            List.of(
                                    new SimpleGrantedAuthority("ROLE_" + role)
                            )
                    );

            // Step 5: Create Security Context
            SecurityContext context =
                    SecurityContextHolder.createEmptyContext();

            context.setAuthentication(authentication);

            SecurityContextHolder.setContext(context);

            // Step 6: Save authentication in HTTP session
            securityContextRepository.saveContext(
                    context,
                    httpRequest,
                    httpResponse
            );

            // Step 7: Return success response
            return ResponseEntity.ok("Login successful!");

        } catch (IllegalArgumentException e) {

            SecurityContextHolder.clearContext();

            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
