package com.jcode.jcomercy.resourcesecurity;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.WebApplicationContextRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.web.FilterChainProxy;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Una sola cadena de seguridad para toda la aplicación: cada módulo aporta sus rutas públicas, la llave y el emisor son
 * los mismos y CORS se configura una sola vez, con los orígenes por propiedad (ERR-064).
 */
class SecurityChainConfigurationTest {

    private final WebApplicationContextRunner runner = new WebApplicationContextRunner()
            .withUserConfiguration(SecurityChainConfiguration.class, TwoModules.class)
            .withPropertyValues("security.jwt.secret=" + JwtTokenServiceTest.SECRET, "security.jwt.issuer=jcomercy",
                    "security.cors.allowed-origins=http://localhost:5173, http://127.0.0.1:5173");

    @Configuration
    static class TwoModules {
        @Bean PublicRoutes companyRoutes() { return () -> List.of("/api/v1/auth/login", "/swagger-ui/**"); }
        @Bean PublicRoutes inventoryRoutes() { return () -> List.of("/actuator/health"); }
    }

    @Test
    @DisplayName("Las rutas públicas de todos los módulos quedan abiertas y lo demás pide sesión (401)")
    void publicRoutesOfEveryModuleAreOpenAndTheRestNeedsASession() {
        runner.run(context -> {
            var proxy = context.getBean(FilterChainProxy.class);
            for (String open : List.of("/api/v1/auth/login", "/swagger-ui/index.html", "/actuator/health")) {
                var response = call(proxy, "GET", open, null, null);
                assertThat(response.getStatus()).as(open).isNotEqualTo(401);
            }
            assertThat(call(proxy, "GET", "/api/v1/companies/cmp_1/products", null, null).getStatus()).isEqualTo(401);
            assertThat(call(proxy, "GET", "/api/v1/accounts/acc_1", null, "Bearer no-es-un-token").getStatus()).isEqualTo(401);
        });
    }

    @Test
    @DisplayName("Un token válido pasa la cadena")
    void aValidTokenGetsThrough() {
        runner.run(context -> {
            var token = Jwts.builder().subject("usuario-1").issuer("jcomercy")
                    .expiration(new Date(System.currentTimeMillis() + 60_000))
                    .signWith(Keys.hmacShaKeyFor(JwtTokenServiceTest.SECRET.getBytes(StandardCharsets.UTF_8))).compact();
            var response = call(context.getBean(FilterChainProxy.class), "GET", "/api/v1/companies/cmp_1/products", null,
                    "Bearer " + token);
            assertThat(response.getStatus()).isNotEqualTo(401);
        });
    }

    @Test
    @DisplayName("CORS: una sola configuración, con los orígenes de la propiedad y los encabezados de todos los módulos")
    void oneCorsConfigurationWithTheOriginsOfTheProperty() {
        runner.run(context -> {
            assertThat(context).hasSingleBean(CorsConfigurationSource.class);
            var request = new MockHttpServletRequest("GET", "/api/v1/anything");
            CorsConfiguration cors = context.getBean(CorsConfigurationSource.class).getCorsConfiguration(request);
            assertThat(cors.getAllowedOrigins()).containsExactly("http://localhost:5173", "http://127.0.0.1:5173");
            assertThat(cors.getAllowedHeaders()).contains("Authorization", "Idempotency-Key", "X-Correlation-Id",
                    "X-GraphQL-Operation-Hash");
            assertThat(cors.getAllowedMethods()).contains("GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS");
        });
    }

    @Test
    @DisplayName("CORS: una petición de un origen permitido lleva la cabecera, y la de otro origen se rechaza (403)")
    void allowedOriginIsAnsweredAndOthersRejected() {
        runner.run(context -> {
            var proxy = context.getBean(FilterChainProxy.class);
            var allowed = call(proxy, "OPTIONS", "/api/v1/companies/cmp_1/products", "http://localhost:5173", null);
            assertThat(allowed.getHeader("Access-Control-Allow-Origin")).isEqualTo("http://localhost:5173");
            var other = call(proxy, "POST", "/api/v1/auth/login", "http://sitio-ajeno.example", null);
            assertThat(other.getStatus()).isEqualTo(403);
        });
    }

    private static MockHttpServletResponse call(FilterChainProxy proxy, String method, String path, String origin,
                                                String authorization) {
        var request = new MockHttpServletRequest(method, path);
        request.setServletPath(path);
        if (origin != null) {
            request.addHeader("Origin", origin);
            if ("OPTIONS".equals(method)) {
                request.addHeader("Access-Control-Request-Method", "GET");
            }
        }
        if (authorization != null) {
            request.addHeader("Authorization", authorization);
        }
        var response = new MockHttpServletResponse();
        try {
            proxy.doFilter(request, response, new MockFilterChain());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
        return response;
    }
}
