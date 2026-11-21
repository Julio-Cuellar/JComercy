package com.jcode.jcomercy.resourcesecurity;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Registra el lector del token y el filtro. Este módulo queda fuera del paquete que escanea cada aplicación, así que
 * cada una lo importa con {@code @Import(ResourceSecurityConfiguration.class)}.
 * <p>
 * Lee {@code security.jwt.secret} y {@code security.jwt.issuer}, los mismos que firman el token en company-management.
 * La autorización ({@link JwtAuthorizationService}) no se registra aquí: cada aplicación declara la suya, para que
 * nunca haya dos beans del mismo tipo.
 */
@Configuration(proxyBeanMethods = false)
public class ResourceSecurityConfiguration {

    /** Con nombre propio: company-management tiene su propio {@code jwtTokenService}, que además emite. */
    @Bean("resourceJwtTokenService")
    JwtTokenService jwtTokenService(@Value("${security.jwt.secret}") String secret,
                                    @Value("${security.jwt.issuer}") String issuer) {
        return new JwtTokenService(secret, issuer);
    }

    @Bean("resourceJwtAuthenticationFilter")
    JwtAuthenticationFilter jwtAuthenticationFilter(JwtTokenService tokenService) {
        return new JwtAuthenticationFilter(tokenService);
    }
}
