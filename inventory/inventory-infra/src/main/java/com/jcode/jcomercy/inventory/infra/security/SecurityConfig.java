package com.jcode.jcomercy.inventory.infra.security;

import com.jcode.jcomercy.resourcesecurity.PublicRoutes;
import com.jcode.jcomercy.resourcesecurity.SecurityChainConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;

import java.util.List;

/**
 * Lo propio de inventario en la seguridad: sus rutas públicas. La cadena, el filtro del token y CORS son únicos y viven en
 * {@link SecurityChainConfiguration}.
 */
@Configuration
@Import(SecurityChainConfiguration.class)
public class SecurityConfig {

    @Bean
    PublicRoutes inventoryPublicRoutes() {
        return () -> List.of(
                "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**", "/openapi-inventory-v1.yaml",
                "/actuator/health", "/actuator/health/**");
    }
}
