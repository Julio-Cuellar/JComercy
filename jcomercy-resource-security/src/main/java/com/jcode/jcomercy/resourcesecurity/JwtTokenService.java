package com.jcode.jcomercy.resourcesecurity;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

public class JwtTokenService {

    private final SecretKey key;
    private final String issuer;

    public JwtTokenService(@Value("${security.jwt.secret}") String secret,
                           @Value("${security.jwt.issuer}") String issuer) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("security.jwt.secret debe tener al menos 32 bytes");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.issuer = issuer;
    }

    public Claims parse(String token) {
        return Jwts.parser().verifyWith(key).requireIssuer(issuer).build()
                .parseSignedClaims(token).getPayload();
    }

    /**
     * La autenticación de un encabezado {@code Authorization: Bearer ...}, la misma que arma el filtro: sujeto, permisos
     * ({@code PERM_<permiso>}) y alcance de empresas y sucursales. Vacío si no hay encabezado, no es Bearer, el token no
     * es válido o no trae sujeto. Sirve a quien atiende una llamada dentro del proceso, donde no pasó por el filtro.
     */
    public Optional<Authentication> authenticationOf(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            return Optional.empty();
        }
        try {
            return Optional.ofNullable(toAuthentication(parse(authorizationHeader.substring(7))));
        } catch (RuntimeException e) {
            return Optional.empty();
        }
    }

    /**
     * La autenticación de los datos de un token ya leído; {@code null} si no trae sujeto o si su {@code ctx} (la empresa
     * en la que se entró, solo en los tokens de empresa) no es un texto con contenido.
     */
    static Authentication toAuthentication(Claims claims) {
        if (claims.getSubject() == null || claims.getSubject().isBlank()) {
            return null;
        }
        Object companyContext = claims.get("ctx");
        if (companyContext != null && !(companyContext instanceof String value && !value.isBlank())) {
            return null;
        }
        var authentication = new UsernamePasswordAuthenticationToken(claims.getSubject(), null, authorities(claims));
        authentication.setDetails(new JwtContext(claims.getSubject(), JwtContext.claimValues(claims.get("companyIds")),
                JwtContext.claimValues(claims.get("branchIds")), (String) companyContext));
        return authentication;
    }

    static List<SimpleGrantedAuthority> authorities(Claims claims) {
        Object permissions = claims.get("permissions");
        if (!(permissions instanceof String value) || value.isBlank()) return List.of();
        return Arrays.stream(value.split(" ")).filter(p -> !p.isBlank())
                .map(p -> new SimpleGrantedAuthority("PERM_" + p)).toList();
    }
}
