package com.jcode.jcomercy.resourcesecurity;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class JwtAuthenticationFilterTest {

    private static final String SECRET = JwtTokenServiceTest.SECRET;
    private final JwtAuthenticationFilter filter = new JwtAuthenticationFilter(new JwtTokenService(SECRET, "jcomercy"));
    private final MockHttpServletResponse response = new MockHttpServletResponse();
    private final MockFilterChain chain = new MockFilterChain();

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("Sin cabecera Authorization no se autentica, y la petición sigue su camino")
    void withoutAuthorizationHeaderNobodyIsAuthenticated() throws Exception {
        filter.doFilter(new MockHttpServletRequest("GET", "/api/v1/sales"), response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        assertThat(chain.getRequest()).isNotNull();
    }

    @Test
    @DisplayName("Una cabecera que no es Bearer se ignora")
    void aNonBearerHeaderIsIgnored() throws Exception {
        var request = request("Basic dXN1YXJpbzpjbGF2ZQ==");

        filter.doFilter(request, response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        assertThat(chain.getRequest()).isNotNull();
    }

    @Test
    @DisplayName("Un token inválido limpia el contexto y la petición sigue sin sesión")
    void anInvalidTokenClearsTheContext() throws Exception {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("previo", null, List.of(new SimpleGrantedAuthority("PERM_*"))));

        filter.doFilter(request("Bearer esto-no-es-un-token"), response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        assertThat(chain.getRequest()).isNotNull();
    }

    @Test
    @DisplayName("Un token firmado con otra llave tampoco autentica")
    void aForgedTokenDoesNotAuthenticate() throws Exception {
        var forged = JwtTokenServiceTest.token("otra-llave-distinta-con-al-menos-32-bytes-99999", "jcomercy", "intruso", 60_000);

        filter.doFilter(request("Bearer " + forged), response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }

    @Test
    @DisplayName("Un token válido deja la sesión con sus permisos PERM_ y el contexto de empresas y sucursales")
    @SuppressWarnings("unchecked")
    void aValidTokenAuthenticatesWithPermissionsAndContext() throws Exception {
        var token = Jwts.builder().subject("usuario-1").issuer("jcomercy")
                .claim("permissions", "sales.read inventory.stock.*  ")
                .claim("companyIds", List.of("cmp_a"))
                .claim("branchIds", List.of("br_a1", "br_a2"))
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8))).compact();

        filter.doFilter(request("Bearer " + token), response, chain);

        var authentication = SecurityContextHolder.getContext().getAuthentication();
        assertThat(authentication.getName()).isEqualTo("usuario-1");
        assertThat(authentication.getAuthorities()).extracting(Object::toString)
                .containsExactly("PERM_sales.read", "PERM_inventory.stock.*");
        assertThat(authentication.getDetails()).isEqualTo(
                new JwtContext("usuario-1", List.of("cmp_a"), List.of("br_a1", "br_a2")));
        assertThat(chain.getRequest()).isNotNull();
    }

    @Test
    @DisplayName("Un token sin permisos autentica, pero sin ninguna autoridad")
    void aTokenWithoutPermissionsHasNoAuthorities() throws Exception {
        filter.doFilter(request("Bearer " + JwtTokenServiceTest.token(SECRET, "jcomercy", "usuario-1", 60_000)),
                response, chain);

        var authentication = SecurityContextHolder.getContext().getAuthentication();
        assertThat(authentication.getName()).isEqualTo("usuario-1");
        assertThat(authentication.getAuthorities()).isEmpty();
        assertThat(JwtContext.from(authentication).companyIds()).isEmpty();
    }

    @Test
    @DisplayName("Un token sin sujeto no autentica a nadie")
    void aTokenWithoutSubjectDoesNotAuthenticate() throws Exception {
        var token = Jwts.builder().issuer("jcomercy")
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8))).compact();

        filter.doFilter(request("Bearer " + token), response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        assertThat(chain.getRequest()).isNotNull();
    }

    @Test
    @DisplayName("El claim ctx (la empresa en la que se entró) queda en el contexto; sin él, es un token de cuenta")
    void theCompanyContextClaimIsKept() throws Exception {
        var withCtx = Jwts.builder().subject("cuenta-1").issuer("jcomercy").claim("ctx", "cmp_a")
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8))).compact();
        filter.doFilter(request("Bearer " + withCtx), response, chain);
        assertThat(JwtContext.from(SecurityContextHolder.getContext().getAuthentication()).companyContext()).isEqualTo("cmp_a");

        SecurityContextHolder.clearContext();
        filter.doFilter(request("Bearer " + JwtTokenServiceTest.token(SECRET, "jcomercy", "cuenta-1", 60_000)), response,
                new MockFilterChain());
        assertThat(JwtContext.from(SecurityContextHolder.getContext().getAuthentication()).companyContext()).isNull();
    }

    @Test
    @DisplayName("Un token cuyo ctx no es un texto con contenido no autentica (la regla que company-management ya tenía)")
    void aMalformedCompanyContextDoesNotAuthenticate() throws Exception {
        for (Object ctx : new Object[] {"  ", 42, List.of("cmp_a")}) {
            var token = Jwts.builder().subject("cuenta-1").issuer("jcomercy").claim("ctx", ctx)
                    .expiration(new Date(System.currentTimeMillis() + 60_000))
                    .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8))).compact();
            SecurityContextHolder.clearContext();

            filter.doFilter(request("Bearer " + token), response, new MockFilterChain());

            assertThat(SecurityContextHolder.getContext().getAuthentication()).as("ctx=" + ctx).isNull();
        }
    }

    private static MockHttpServletRequest request(String authorization) {
        var request = new MockHttpServletRequest("GET", "/api/v1/sales");
        request.addHeader("Authorization", authorization);
        return request;
    }
}
