package com.umdelivery.api.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthFilter;
    private final AuthenticationProvider authenticationProvider;
    private final String jwtSecretKey;
    private final String activeProfile;
    private final String frontendOrigins;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthFilter,
            AuthenticationProvider authenticationProvider,
            @org.springframework.beans.factory.annotation.Value("${application.security.jwt.secret-key}") String jwtSecretKey,
            @org.springframework.beans.factory.annotation.Value("${spring.profiles.active:default}") String activeProfile,
            @org.springframework.beans.factory.annotation.Value("${cors.allowed-origins:}") String frontendOrigins) {
        this.jwtAuthFilter = jwtAuthFilter;
        this.authenticationProvider = authenticationProvider;
        this.jwtSecretKey = jwtSecretKey;
        this.activeProfile = activeProfile;
        this.frontendOrigins = frontendOrigins;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .authorizeHttpRequests(auth -> auth
                        // Public endpoints
                        .requestMatchers(org.springframework.http.HttpMethod.OPTIONS, "/**").permitAll() // CRITICAL:
                                                                                                         // Allow
                                                                                                         // Preflight
                        .requestMatchers("/auth/**").permitAll()
                        .requestMatchers("/drivers/register").permitAll()
                        .requestMatchers("/drivers/vehicle-types").permitAll()
                        .requestMatchers("/events/**").permitAll()
                        .requestMatchers("/api/health").permitAll()
                        .requestMatchers("/health").permitAll()
                        .requestMatchers("/build-info").permitAll()
                        .requestMatchers("/error").permitAll()
                        // Map and routing endpoints (public for frontend)
                        .requestMatchers("/locations/**").permitAll()
                        .requestMatchers("/route/**").permitAll()
                        // Admin OSM sync (Protected by RBAC)
                        .requestMatchers("/admin/osm/**").hasRole("ADMIN")
                        // Swagger/OpenAPI
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**").permitAll()
                        // All other requests -> Authenticated
                        .anyRequest().authenticated())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authenticationProvider(authenticationProvider)
                .addFilterBefore((request, response, chain) -> {
                    // Debug logging removed for production
                    chain.doFilter(request, response);
                }, org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(jwtAuthFilter,
                        org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public org.springframework.security.config.annotation.web.configuration.WebSecurityCustomizer webSecurityCustomizer() {
        return (web) -> web.ignoring().requestMatchers("/health", "/error", "/build-info");
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        // STRICT CORS: Use configured patterns only.
        // This allows 'http://192.168.*:3000' without allowing 'http://evil-site.com'
        if (frontendOrigins != null && !frontendOrigins.isBlank()) {
            configuration.setAllowedOriginPatterns(List.of(frontendOrigins.split(",")));
        } else {
            // Safe Fallback
            configuration.setAllowedOriginPatterns(List.of("http://localhost:3000"));
        }

        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L); // Cache preflight for 1 hour

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

}
