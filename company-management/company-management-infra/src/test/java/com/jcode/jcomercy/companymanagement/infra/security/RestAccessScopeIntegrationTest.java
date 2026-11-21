package com.jcode.jcomercy.companymanagement.infra.security;

import com.jcode.jcomercy.probe.otro.ForeignProbeController;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Los interceptores de propiedad y de permisos son de company-management: solo revisan a sus propios controladores. En
 * una sola aplicación comparten el prefijo {@code /api/v1/companies/{...}/**} con inventario y ventas, y no deben
 * revisar las rutas ajenas (F4.3). Se prueba con un controlador ajeno que, a propósito, nombra su variable de ruta como
 * company-management ({@code publicCompanyId}), que es el peor caso.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(ForeignProbeController.class)
class RestAccessScopeIntegrationTest {

    private static final String SECRET = "local-only-change-me-012345678901234567890123456789";

    @Autowired private MockMvc mockMvc;

    @Test
    @DisplayName("Una ruta de otro módulo bajo /companies/{id} no pasa por los interceptores de company-management")
    void aForeignRouteIsNotChecked() throws Exception {
        // Un token de cuenta, sin empresa elegida: en una ruta de company-management se rechazaría con 403.
        mockMvc.perform(get("/api/v1/companies/{publicCompanyId}/probe", "cmp_ajena").header("Authorization", accountToken()))
            .andExpect(status().isOk()).andExpect(content().string("probe-ok"));
    }

    @Test
    @DisplayName("Las rutas de company-management siguen revisadas: el mismo token sin empresa elegida se rechaza")
    void itsOwnRoutesAreStillChecked() throws Exception {
        mockMvc.perform(get("/api/v1/companies/{publicCompanyId}/branches", "cmp_ajena").header("Authorization", accountToken()))
            .andExpect(status().isForbidden());
    }

    private static String accountToken() {
        return "Bearer " + Jwts.builder().subject("acc_probe").issuer("jcomercy")
            .expiration(new Date(System.currentTimeMillis() + 3_600_000))
            .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8))).compact();
    }
}
