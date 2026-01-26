package com.umdelivery.api.config;

import com.umdelivery.api.service.JwtService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final org.slf4j.Logger logger = org.slf4j.LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    private final JwtService jwtService;
    private final com.umdelivery.api.repository.UserRepository userRepository;

    public JwtAuthenticationFilter(JwtService jwtService, com.umdelivery.api.repository.UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain) throws ServletException, IOException {
        final String authHeader = request.getHeader("Authorization");
        final String jwt;
        final String userId;

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            logger.info("AUTH_TRACE: No Bearer token present. Header: {}", authHeader != null ? "<masked>" : "null");
            filterChain.doFilter(request, response);
            return;
        }

        try {
            jwt = authHeader.substring(7);
            userId = jwtService.extractUserId(jwt);

            // DEBUG: Log interception (Debug level only)
            logger.info("AUTH_TRACE: Processing token for user ID: {}", userId);

            if (userId != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                // Load User by ID (Principal)
                UserDetails userDetails = this.userRepository.findById(java.util.UUID.fromString(userId))
                        .orElse(null);

                if (userDetails != null && jwtService.isTokenValid(jwt, userDetails)) {
                    UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            userDetails.getAuthorities());
                    authToken.setDetails(
                            new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                    logger.info("AUTH_TRACE: Authenticated user: {} with roles: {}", userDetails.getUsername(),
                            userDetails.getAuthorities());
                } else {
                    logger.warn("AUTH_TRACE: Invalid token or user not found for ID: {}", userId);
                }
            }
        } catch (io.jsonwebtoken.ExpiredJwtException e) {
            logger.warn("EVENT=AUTHN_FAIL reason=EXPIRED path={} method={}", request.getRequestURI(),
                    request.getMethod());
            // Intentionally not re-throwing to allow default handling/response, but logging
            // clearly.
        } catch (io.jsonwebtoken.security.SignatureException | io.jsonwebtoken.MalformedJwtException e) {
            logger.warn("EVENT=AUTHN_FAIL reason=INVALID_SIGNATURE path={} method={}", request.getRequestURI(),
                    request.getMethod());
        } catch (Exception e) {
            logger.error("EVENT=AUTHN_FAIL reason=UNKNOWN_ERROR path={} method={} error={}", request.getRequestURI(),
                    request.getMethod(), e.getMessage());
        }
        filterChain.doFilter(request, response);
    }
}
