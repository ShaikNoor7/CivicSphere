package com.example.demo.config;

import java.util.ArrayList;
import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        CookieCsrfTokenRepository csrfRepository =
                CookieCsrfTokenRepository.withHttpOnlyFalse();

        CsrfTokenRequestAttributeHandler csrfHandler =
                new CsrfTokenRequestAttributeHandler();

        http

            // ==========================================
            // CORS CONFIGURATION
            // ==========================================

            .cors(Customizer.withDefaults())

            // ==========================================
            // CSRF PROTECTION
            // ==========================================

            .csrf(csrf -> csrf
                    .csrfTokenRepository(csrfRepository)
                    .csrfTokenRequestHandler(csrfHandler)
            )

            // ==========================================
            // AUTHORIZATION
            // ==========================================

            .authorizeHttpRequests(auth -> auth

                    // Allow preflight requests
                    .requestMatchers(
                            HttpMethod.OPTIONS,
                            "/**"
                    ).permitAll()

                    // Public GET endpoints
                    .requestMatchers(
                            HttpMethod.GET,
                            "/",
                            "/error",
                            "/api/csrf",
                            "/api/auth/status"
                    ).permitAll()

                    // Public registration and login
                    .requestMatchers(
                            HttpMethod.POST,
                            "/api/citizens/register",
                            "/api/citizens/login"
                    ).permitAll()

                    // ==================================
                    // ADMIN ENDPOINTS
                    // ==================================

                    // All /api/admin/** endpoints
                    // require ROLE_ADMIN
                    .requestMatchers(
                            "/api/admin/**"
                    ).hasRole("ADMIN")

                    // Admin complaint status update
                    .requestMatchers(
                            HttpMethod.PUT,
                            "/api/complaints/admin/**"
                    ).hasRole("ADMIN")

                    // ==================================
                    // ALL OTHER ENDPOINTS
                    // ==================================

                    .anyRequest().authenticated()
            )

            // ==========================================
            // SESSION MANAGEMENT
            // ==========================================

            .sessionManagement(session -> session
                    .sessionCreationPolicy(
                            SessionCreationPolicy.IF_REQUIRED
                    )
            )

            // ==========================================
            // DISABLE FORM LOGIN
            // ==========================================

            .formLogin(AbstractHttpConfigurer::disable)

            // ==========================================
            // DISABLE HTTP BASIC
            // ==========================================

            .httpBasic(AbstractHttpConfigurer::disable)

            // ==========================================
            // LOGOUT
            // ==========================================

            .logout(logout -> logout

                    .logoutUrl("/api/auth/logout")

                    .invalidateHttpSession(true)

                    .clearAuthentication(true)

                    .deleteCookies(
                            "JSESSIONID",
                            "XSRF-TOKEN"
                    )

                    .logoutSuccessHandler(
                            (request, response, authentication) -> {

                                response.setStatus(200);

                                response.setContentType(
                                        "application/json"
                                );

                                response.setCharacterEncoding("UTF-8");

                                response.getWriter().write(
                                        "{\"message\":\"Logged out successfully\"}"
                                );
                            }
                    )
            );

        return http.build();
    }

    // ==========================================
    // CORS CONFIGURATION SOURCE
    // ==========================================

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        List<String> allowedOrigins = new ArrayList<>();

        // Local frontend
        allowedOrigins.add("http://127.0.0.1:5500");
        allowedOrigins.add("http://localhost:5500");

        // Production frontend
        allowedOrigins.add(
                "https://civicsphere-dalp.netlify.app"
        );

        // Render environment variable
        String frontendUrl = System.getenv("FRONTEND_URL");

        if (frontendUrl != null && !frontendUrl.isBlank()) {

            String origin = frontendUrl.trim()
                    .replaceAll("/+$", "");

            if (!allowedOrigins.contains(origin)) {
                allowedOrigins.add(origin);
            }
        }

        configuration.setAllowedOrigins(allowedOrigins);

        configuration.setAllowedMethods(List.of(
                "GET",
                "POST",
                "PUT",
                "PATCH",
                "DELETE",
                "OPTIONS"
        ));

        configuration.setAllowedHeaders(List.of(
                "Content-Type",
                "X-XSRF-TOKEN",
                "Accept",
                "Origin"
        ));

        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
                "/**",
                configuration
        );

        return source;
    }
}