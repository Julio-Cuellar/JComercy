package com.jcode.jcomercy.inventory.infra.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

@SpringBootTest
@AutoConfigureMockMvc
class CorsOriginsIntegrationTest {

    private static final String SECRET = "local-only-change-me-012345678901234567890123456789";

    @Autowired private MockMvc mockMvc;

    @Test
    void allowsLocalFrontendAndRejectsUnlistedOrigin() throws Exception {
        var token = token();

        mockMvc.perform(post("/api/v1/cors-probe")
                .header("Origin", "http://localhost:5173")
                .header("Authorization", token))
            .andExpect(result -> assertNotEquals(403, result.getResponse().getStatus()));

        mockMvc.perform(post("/api/v1/cors-probe")
                .header("Origin", "http://127.0.0.1:5173")
                .header("Authorization", token))
            .andExpect(result -> assertNotEquals(403, result.getResponse().getStatus()));

        mockMvc.perform(post("/api/v1/cors-probe")
                .header("Origin", "https://ejemplo.mx")
                .header("Authorization", token))
            .andExpect(result -> assertEquals(403, result.getResponse().getStatus()));
    }

    private static String token() {
        SecretKey key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
        return "Bearer " + Jwts.builder()
            .subject("usuario-cors-test")
            .issuer("jcomercy")
            .claim("companyIds", List.of("cmp_cors_test"))
            .claim("branchIds", List.of("br_cors_test"))
            .claim("permissions", "*")
            .expiration(new Date(System.currentTimeMillis() + 3600_000))
            .signWith(key)
            .compact();
    }
}
