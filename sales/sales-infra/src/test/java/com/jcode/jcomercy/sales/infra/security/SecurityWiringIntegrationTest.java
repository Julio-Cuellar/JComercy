package com.jcode.jcomercy.sales.infra.security;

import com.jcode.jcomercy.resourcesecurity.JwtAuthenticationFilter;
import com.jcode.jcomercy.resourcesecurity.JwtAuthorizationService;
import com.jcode.jcomercy.resourcesecurity.JwtTokenService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * La seguridad de lectura del token vive en {@code jcomercy-resource-security}, que queda fuera del paquete que escanea
 * ventas. Si la aplicación deja de importar su configuración, arranca sin filtro; si declara dos autorizaciones, los
 * controladores no arrancan. Aquí se comprueba el cableado, con la aplicación entera.
 */
@SpringBootTest
class SecurityWiringIntegrationTest {

    @Autowired private ApplicationContext context;

    @Test
    @DisplayName("Ventas tiene un solo lector del token, un solo filtro y una sola autorización, la base compartida")
    void salesUsesTheSharedSecurity() {
        assertThat(context.getBeansOfType(JwtTokenService.class)).hasSize(1);
        assertThat(context.getBeansOfType(JwtAuthenticationFilter.class)).hasSize(1);
        assertThat(context.getBeansOfType(JwtAuthorizationService.class)).hasSize(1)
                .allSatisfy((name, bean) -> assertThat(bean.getClass()).isEqualTo(JwtAuthorizationService.class));
    }
}
