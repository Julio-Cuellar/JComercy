package com.jcode.jcomercy.companymanagement.infra.security;

import com.jcode.jcomercy.resourcesecurity.PublicRoutes;
import com.jcode.jcomercy.resourcesecurity.SecurityChainConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;

import java.util.List;

/**
 * Lo propio de company-management en la seguridad: sus rutas públicas. La cadena, el filtro del token y CORS son únicos y viven en
 * {@link SecurityChainConfiguration}.
 */
@Configuration
@Import(SecurityChainConfiguration.class)
public class SecurityConfig {

    @Bean
    PublicRoutes companymanagementPublicRoutes() {
        return () -> List.of(
                "/api/v1/accounts/registration",
                "/api/v1/auth/login",
                "/api/v1/auth/refresh",
                "/api/v1/auth/password-recovery",
                "/api/v1/auth/password-recovery/confirm",
                // La persona que abre el enlace de su invitación todavía no tiene sesión: la identifica el código del correo.
                "/api/v1/employee-invitations/**",
                "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**", "/openapi-company-management-v1.yaml",
                "/actuator/health", "/actuator/health/**");
    }
}
