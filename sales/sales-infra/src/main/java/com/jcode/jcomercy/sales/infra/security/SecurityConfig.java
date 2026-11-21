package com.jcode.jcomercy.sales.infra.security;

import com.jcode.jcomercy.resourcesecurity.PublicRoutes;
import com.jcode.jcomercy.resourcesecurity.JwtAuthorizationService;
import com.jcode.jcomercy.resourcesecurity.SecurityChainConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;

import java.util.List;

/**
 * Lo propio de ventas en la seguridad: sus rutas públicas. La cadena, el filtro del token y CORS son únicos y viven en
 * {@link SecurityChainConfiguration}.
 */
@Configuration
@Import(SecurityChainConfiguration.class)
public class SecurityConfig {

    @Bean
    PublicRoutes salesPublicRoutes() {
        return () -> List.of(
                "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**", "/openapi-sales-v1.yaml",
                "/actuator/health", "/actuator/health/**");
    }

    /**
     * Ventas decide con el token y nada más: usa la autorización base tal cual. Es la principal del tipo base porque, en la
     * aplicación única, la autorización de inventario también es una subclase suya y ventas no debe recibirla.
     */
    @Bean
    @Primary
    JwtAuthorizationService jwtAuthorizationService() {
        return new JwtAuthorizationService();
    }
}
