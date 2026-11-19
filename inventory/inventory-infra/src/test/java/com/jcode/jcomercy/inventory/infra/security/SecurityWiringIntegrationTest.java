package com.jcode.jcomercy.inventory.infra.security;

import com.jcode.jcomercy.resourcesecurity.JwtAuthenticationFilter;
import com.jcode.jcomercy.resourcesecurity.JwtTokenService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * La seguridad de lectura del token vive en {@code jcomercy-resource-security}, que queda fuera del paquete que escanea
 * inventario. Si la aplicación deja de importar su configuración, arranca sin filtro; si la autorización base y la de
 * inventario son beans a la vez, los controladores no arrancan. Aquí se comprueba el cableado, con la aplicación entera.
 */
@SpringBootTest
class SecurityWiringIntegrationTest {

    @Autowired private ApplicationContext context;

    @Test
    @DisplayName("Inventario tiene un solo lector del token y un solo filtro, los compartidos")
    void inventoryUsesTheSharedTokenReaderAndFilter() {
        assertThat(context.getBeansOfType(JwtTokenService.class)).hasSize(1);
        assertThat(context.getBeansOfType(JwtAuthenticationFilter.class)).hasSize(1);
    }

    @Test
    @DisplayName("Inventario tiene una sola autorización, aunque sea del tipo de la base compartida, y es la suya ampliada")
    void inventoryHasASingleAuthorizationAndItIsItsOwn() {
        assertThat(context.getBeansOfType(com.jcode.jcomercy.resourcesecurity.JwtAuthorizationService.class))
                .hasSize(1)
                .allSatisfy((name, bean) -> assertThat(bean).isInstanceOf(JwtAuthorizationService.class));
        assertThat(context.getBeansOfType(JwtAuthorizationService.class)).hasSize(1);
    }
}
