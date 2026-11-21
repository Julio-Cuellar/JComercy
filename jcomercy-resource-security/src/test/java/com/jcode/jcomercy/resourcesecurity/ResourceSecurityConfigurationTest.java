package com.jcode.jcomercy.resourcesecurity;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * El módulo está fuera del paquete que escanea cada aplicación: la configuración es lo que registra el lector del
 * token y el filtro. La autorización no se registra aquí; cada aplicación declara la suya (la de ventas es la base, la
 * de inventario la amplía) y así nunca hay dos del mismo tipo.
 */
class ResourceSecurityConfigurationTest {

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withUserConfiguration(ResourceSecurityConfiguration.class);

    @Test
    @DisplayName("Con la llave y el emisor configurados se registran el lector del token y el filtro, y la autorización no")
    void registersTheTokenReaderAndTheFilter() {
        runner.withPropertyValues("security.jwt.secret=" + JwtTokenServiceTest.SECRET, "security.jwt.issuer=jcomercy")
                .run(context -> {
                    assertThat(context).hasSingleBean(JwtTokenService.class);
                    assertThat(context).hasSingleBean(JwtAuthenticationFilter.class);
                    assertThat(context).doesNotHaveBean(JwtAuthorizationService.class);
                });
    }

    @Test
    @DisplayName("Con una llave de menos de 32 bytes la aplicación no arranca")
    void aShortSecretStopsTheApplication() {
        runner.withPropertyValues("security.jwt.secret=corta", "security.jwt.issuer=jcomercy")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).hasRootCauseMessage("security.jwt.secret debe tener al menos 32 bytes");
                });
    }
}
