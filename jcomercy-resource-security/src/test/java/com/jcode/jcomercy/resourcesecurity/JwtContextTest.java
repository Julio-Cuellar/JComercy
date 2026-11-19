package com.jcode.jcomercy.resourcesecurity;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.util.Arrays;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class JwtContextTest {

    @Test
    @DisplayName("Sin sesión, o con una sesión sin contexto, no se puede tocar ninguna empresa ni sucursal")
    void withoutContextNothingIsReachable() {
        var anonymous = new UsernamePasswordAuthenticationToken("alguien", null, List.of());

        for (var context : List.of(JwtContext.from(null), JwtContext.from(anonymous))) {
            assertThat(context.accountId()).isNull();
            assertThat(context.companyIds()).isEmpty();
            assertThat(context.branchIds()).isEmpty();
            assertThat(context.canAccessCompany("cmp_a")).isFalse();
            assertThat(context.canAccessBranch("br_a1")).isFalse();
        }
    }

    @Test
    @DisplayName("El contexto guardado en la sesión es el que se lee")
    void theContextOfTheSessionIsRead() {
        var stored = new JwtContext("usuario-1", List.of("cmp_a"), List.of("br_a1"));
        var authentication = new UsernamePasswordAuthenticationToken("usuario-1", null, List.of());
        authentication.setDetails(stored);

        assertThat(JwtContext.from(authentication)).isSameAs(stored);
    }

    @Test
    @DisplayName("Solo se accede a lo que nombra el token, y un identificador vacío nunca vale")
    void onlyWhatTheTokenNamesIsReachable() {
        var context = new JwtContext("usuario-1", List.of("cmp_a"), List.of("br_a1"));

        assertThat(context.canAccessCompany("cmp_a")).isTrue();
        assertThat(context.canAccessCompany("cmp_b")).isFalse();
        assertThat(context.canAccessCompany(null)).isFalse();
        assertThat(context.canAccessBranch("br_a1")).isTrue();
        assertThat(context.canAccessBranch("br_b1")).isFalse();
        assertThat(context.canAccessBranch(null)).isFalse();
    }

    @Test
    @DisplayName("De una lista del token se queda con los textos con contenido, sin repetir y en el mismo orden")
    void claimValuesKeepsTheDistinctNonBlankTexts() {
        assertThat(JwtContext.claimValues(Arrays.asList("a", "", " ", "b", "a", 7, null, "c")))
                .containsExactly("a", "b", "c");
        assertThat(JwtContext.claimValues(Set.of("solo"))).containsExactly("solo");
    }

    @Test
    @DisplayName("Si el dato del token no es una lista, no hay valores")
    void claimValuesIgnoresWhatIsNotAList() {
        assertThat(JwtContext.claimValues(null)).isEmpty();
        assertThat(JwtContext.claimValues("cmp_a")).isEmpty();
        assertThat(JwtContext.claimValues(42)).isEmpty();
    }
}
