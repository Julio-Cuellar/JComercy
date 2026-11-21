package com.jcode.jcomercy.companymanagement.infra.security;

import com.jcode.jcomercy.resourcesecurity.JwtAuthenticationFilter;
import com.jcode.jcomercy.resourcesecurity.JwtContext;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Company-management emite los tokens y inventario y ventas los leen con el filtro de {@code jcomercy-resource-security}.
 * Cada lado tiene su propio código (no se comparte: ver BIT-086), así que esta prueba es lo que impide que se
 * separen sin que nadie lo note: lo que emite company-management lo entiende el lector compartido, con la misma llave
 * y el mismo emisor.
 */
class TokensReadableByResourceModulesTest {

    private static final String SECRET = "secreto-de-prueba-con-al-menos-32-bytes-0123456789";
    private final JwtTokenService issuer = new JwtTokenService(SECRET, "jcomercy", 3_600_000L);
    private final JwtAuthenticationFilter resourceFilter = new JwtAuthenticationFilter(
        new com.jcode.jcomercy.resourcesecurity.JwtTokenService(SECRET, "jcomercy"));

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("El token de empresa se lee con su persona, sus permisos, su empresa y sus sucursales")
    void aCompanyTokenIsReadWithPermissionsCompanyAndBranches() throws Exception {
        String token = issuer.issueCompanyToken("acc_1", "com_1",
            List.of("sales.read", "inventory.stock.*"), List.of("br_1", "br_2"));

        var authentication = authenticate(token);

        assertThat(authentication.getName()).isEqualTo("acc_1");
        assertThat(authentication.getAuthorities()).extracting(Object::toString)
            .containsExactly("PERM_sales.read", "PERM_inventory.stock.*");
        assertThat(authentication.getDetails())
            .isEqualTo(new JwtContext("acc_1", List.of("com_1"), List.of("br_1", "br_2"), "com_1"));
    }

    @Test
    @DisplayName("El token de cuenta se lee como una persona sin permisos, empresas ni sucursales")
    void anAccountTokenIsReadAsAPersonWithoutAccess() throws Exception {
        var authentication = authenticate(issuer.issueAccountToken("acc_1"));

        assertThat(authentication.getName()).isEqualTo("acc_1");
        assertThat(authentication.getAuthorities()).isEmpty();
        assertThat(JwtContext.from(authentication).companyIds()).isEmpty();
        assertThat(JwtContext.from(authentication).branchIds()).isEmpty();
    }

    private org.springframework.security.core.Authentication authenticate(String token) throws Exception {
        var request = new MockHttpServletRequest("GET", "/api/v1/sales");
        request.addHeader("Authorization", "Bearer " + token);
        resourceFilter.doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
        return SecurityContextHolder.getContext().getAuthentication();
    }
}
