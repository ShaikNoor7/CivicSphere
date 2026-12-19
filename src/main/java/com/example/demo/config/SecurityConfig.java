package com.example.demo.config;

import java.util.ArrayList;
import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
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

            // CORS Configuration
            .cors(cors -> cors
                    .configurationSource(corsConfigurationSource()))

            // CSRF Protection
            .csrf(csrf -> csrf
                    .csrfTokenRepository(csrfRepository)
                    .csrfTokenRequestHandler(csrfHandler))

            // Authorization Configuration
            .authorizeHttpRequests(auth -> auth

                    // Public website endpoints
                    .requestMatchers(
                            HttpMethod.GET,
                            "/",
                            "/error"
                    ).permitAll()

                    // Public GET APIs
                    .requestMatchers(
                            HttpMethod.GET,
                            "/api/csrf",
                            "/api/auth/status"
                    ).permitAll()

                    // Public Registration and Login
                    .requestMatchers(
                            HttpMethod.POST,
                            "/api/citizens/register",
                            "/api/citizens/login"
                    ).permitAll()

                    // Admin APIs
                    .requestMatchers("/api/admin/**")
                    .hasRole("ADMIN")

                    // Admin Complaint Status Update
                    .requestMatchers(
                            HttpMethod.PUT,
                            "/api/complaints/admin/**"
                    ).hasRole("ADMIN")

                    // All remaining requests require authentication
                    .anyRequest().authenticated()
            )

            // Session Management
            .sessionManagement(session -> session
                    .sessionCreationPolicy(
                            SessionCreationPolicy.IF_REQUIRED
                    ))

            // Disable Default Login Mechanisms
            .formLogin(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)

            // Logout Configuration
            .logout(logout -> logout
                    .logoutUrl("/api/auth/logout")
                    .invalidateHttpSession(true)
                    .clearAuthentication(true)
                    .deleteCookies("JSESSIONID", "XSRF-TOKEN")
                    .logoutSuccessHandler((request, response, authentication) -> {

                        response.setStatus(200);
                        response.setContentType("application/json");
                        response.setCharacterEncoding("UTF-8");

                        response.getWriter().write(
                                "{\"message\":\"Logged out successfully\"}"
                        );
                    })
            );

        return http.build();
    }

    // ==========================================
    // CORS CONFIGURATION
    // ==========================================

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        List<String> allowedOrigins = new ArrayList<>();

        // Local development
        allowedOrigins.add("http://127.0.0.1:5500");
        allowedOrigins.add("http://localhost:5500");

        // Production frontend URL from Render environment variable
        String frontendUrl = System.getenv("FRONTEND_URL");

        if (frontendUrl != null && !frontendUrl.isBlank()) {
            allowedOrigins.add(frontendUrl.trim());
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

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}