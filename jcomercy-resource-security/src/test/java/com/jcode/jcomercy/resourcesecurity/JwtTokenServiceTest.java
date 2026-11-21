package com.jcode.jcomercy.resourcesecurity;

import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.IncorrectClaimException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Quien sirve recursos solo lee el token: lo acepta si lo firmó company-management con la misma llave y el mismo emisor. */
class JwtTokenServiceTest {

    static final String SECRET = "secreto-de-prueba-con-al-menos-32-bytes-0123456789";
    private final JwtTokenService tokens = new JwtTokenService(SECRET, "jcomercy");

    @Test
    @DisplayName("Un token firmado con la llave y el emisor correctos se lee")
    void aValidTokenIsParsed() {
        var claims = tokens.parse(token(SECRET, "jcomercy", "usuario-1", 60_000));

        assertThat(claims.getSubject()).isEqualTo("usuario-1");
        assertThat(claims.getIssuer()).isEqualTo("jcomercy");
    }

    @Test
    @DisplayName("Un token firmado con otra llave se rechaza")
    void aTokenSignedWithAnotherKeyIsRejected() {
        var forged = token("otra-llave-distinta-con-al-menos-32-bytes-99999", "jcomercy", "intruso", 60_000);

        assertThatThrownBy(() -> tokens.parse(forged)).isInstanceOf(JwtException.class);
    }

    @Test
    @DisplayName("Un token de otro emisor se rechaza")
    void aTokenFromAnotherIssuerIsRejected() {
        var other = token(SECRET, "otro-emisor", "usuario-1", 60_000);

        assertThatThrownBy(() -> tokens.parse(other)).isInstanceOf(IncorrectClaimException.class);
    }

    @Test
    @DisplayName("Un token vencido se rechaza")
    void anExpiredTokenIsRejected() {
        var expired = token(SECRET, "jcomercy", "usuario-1", -60_000);

        assertThatThrownBy(() -> tokens.parse(expired)).isInstanceOf(ExpiredJwtException.class);
    }

    @Test
    @DisplayName("Un texto que no es un token se rechaza")
    void garbageIsRejected() {
        assertThatThrownBy(() -> tokens.parse("no-es-un-token")).isInstanceOf(JwtException.class);
    }

    @Test
    @DisplayName("La llave de menos de 32 bytes no deja arrancar")
    void aShortSecretFailsToStart() {
        assertThatThrownBy(() -> new JwtTokenService("corta", "jcomercy"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("security.jwt.secret debe tener al menos 32 bytes");
        assertThatThrownBy(() -> new JwtTokenService(null, "jcomercy"))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    @DisplayName("Un encabezado Bearer válido da la misma autenticación que el filtro: sujeto, permisos y alcance")
    void aBearerHeaderBecomesTheSameAuthenticationAsTheFilter() {
        String token = Jwts.builder().subject("usuario-1").issuer("jcomercy")
                .claim("companyIds", java.util.List.of("cmp_1")).claim("branchIds", java.util.List.of("br_1"))
                .claim("permissions", "inventory.stock.write inventory.products.read")
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8))).compact();

        var authentication = tokens.authenticationOf("Bearer " + token).orElseThrow();

        assertThat(authentication.getName()).isEqualTo("usuario-1");
        assertThat(authentication.getAuthorities()).extracting(Object::toString)
                .containsExactlyInAnyOrder("PERM_inventory.stock.write", "PERM_inventory.products.read");
        var context = JwtContext.from(authentication);
        assertThat(context.canAccessCompany("cmp_1")).isTrue();
        assertThat(context.canAccessBranch("br_1")).isTrue();
        assertThat(context.canAccessCompany("cmp_2")).isFalse();
    }

    @Test
    @DisplayName("Sin encabezado, sin Bearer, con un token mal firmado o sin sujeto no hay autenticación")
    void noAuthenticationWithoutAValidBearerToken() {
        assertThat(tokens.authenticationOf(null)).isEmpty();
        assertThat(tokens.authenticationOf("Basic abc")).isEmpty();
        assertThat(tokens.authenticationOf("Bearer no-es-un-token")).isEmpty();
        assertThat(tokens.authenticationOf("Bearer "
                + token("otra-llave-distinta-con-al-menos-32-bytes-99999", "jcomercy", "intruso", 60_000))).isEmpty();
        assertThat(tokens.authenticationOf("Bearer "
                + token(SECRET, "jcomercy", " ", 60_000))).isEmpty();
    }

    static String token(String secret, String issuer, String subject, long lifetimeMillis) {
        return Jwts.builder().subject(subject).issuer(issuer)
                .expiration(new Date(System.currentTimeMillis() + lifetimeMillis))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
    }
}
