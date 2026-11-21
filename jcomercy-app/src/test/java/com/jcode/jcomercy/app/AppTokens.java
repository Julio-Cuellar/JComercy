package com.jcode.jcomercy.app;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;

/** Tokens de empresa de ejemplo, firmados con la llave local con que arranca la aplicación en pruebas. */
public final class AppTokens {

    private static final String SECRET = "local-only-change-me-012345678901234567890123456789";

    private AppTokens() {
    }

    public static String bearer(String companyId, List<String> branchIds, String permissions) {
        return "Bearer " + Jwts.builder().subject("usuario-app-test").issuer("jcomercy")
            .claim("companyIds", List.of(companyId)).claim("branchIds", branchIds).claim("permissions", permissions)
            .expiration(new Date(System.currentTimeMillis() + 3_600_000))
            .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8))).compact();
    }
}
