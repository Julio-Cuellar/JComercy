package com.jcode.jcomercy.architecture;

import com.tngtech.archunit.base.DescribedPredicate;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.lang.ArchRule;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAnyPackage;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static org.assertj.core.api.Assertions.assertThat;

class ArchitectureRulesTest {
    private static final String COMPANY = "com.jcode.jcomercy.companymanagement";
    private static final String INVENTORY = "com.jcode.jcomercy.inventory";
    private static final String SALES = "com.jcode.jcomercy.sales";
    private static final String CORE = "com.jcode.jcomercy.core..";
    private static final String SECURITY = "com.jcode.jcomercy.resourcesecurity..";
    private static final List<String> CONTEXTS = List.of(COMPANY, INVENTORY, SALES);
    private static final List<String> IMPORTED_PACKAGES = List.of(
            COMPANY + ".domain..", COMPANY + ".application..", COMPANY + ".infra..",
            INVENTORY + ".domain..", INVENTORY + ".application..", INVENTORY + ".infra..", INVENTORY + ".api..",
            SALES + ".domain..", SALES + ".application..", SALES + ".infra..",
            "com.jcode.jcomercy.core..", "com.jcode.jcomercy.resourcesecurity.."
    );

    private static JavaClasses clases;

    @BeforeAll
    static void importarClasesDeProduccion() {
        clases = new ClassFileImporter().importPackages(IMPORTED_PACKAGES.toArray(String[]::new));
        for (String paquete : IMPORTED_PACKAGES) {
            assertPackageImported(paquete);
        }
    }

    @Test
    @DisplayName("Regla 1: el dominio solo depende de su dominio, core y JDK")
    void dominioSoloConoceSuDominioCoreYJdk() {
        for (String contexto : CONTEXTS) {
            String propioDominio = contexto + ".domain..";
            List<String> permitidos = List.of(propioDominio, CORE, "java..", "javax..", "jdk..");
            ArchRule regla = classes().that().resideInAnyPackage(propioDominio)
                    .should().onlyDependOnClassesThat().resideInAnyPackage(permitidos.toArray(String[]::new))
                    .because("Regla 1: mantén el dominio aislado; mueve dependencias técnicas a application o infra.");
            regla.check(clases);
        }
    }

    @Test
    @DisplayName("Regla 2: aplicación solo depende de su dominio, core, JDK, transacciones y SLF4J")
    void aplicacionRespetaDependenciasPermitidas() {
        for (String contexto : CONTEXTS) {
            String propiaAplicacion = contexto + ".application..";
            List<String> permitidos = List.of(
                    propiaAplicacion, contexto + ".domain..", CORE, "java..", "javax..", "jdk..",
                    "org.springframework.transaction..", "org.slf4j.."
            );
            ArchRule regla = classes().that().resideInAnyPackage(propiaAplicacion)
                    .should().onlyDependOnClassesThat().resideInAnyPackage(permitidos.toArray(String[]::new))
                    .because("Regla 2: lleva integraciones y dependencias ajenas a application hacia infra.");
            regla.check(clases);
        }
    }

    @Test
    @DisplayName("Regla 3: un contexto solo ve a otro por su api")
    void contextosSoloSeVenPorSuApi() {
        for (String origen : CONTEXTS) {
            List<String> otros = CONTEXTS.stream().filter(contexto -> !contexto.equals(origen)).toList();
            for (String destino : otros) {
                ArchRule regla = noClasses().that().resideInAnyPackage(origen + "..")
                        .should().dependOnClassesThat(resideInAnyPackage(destino + "..")
                                .and(DescribedPredicate.not(resideInAnyPackage(destino + ".api.."))))
                        .because("Regla 3: " + origen + " solo puede usar de " + destino
                                + " lo que está en su paquete api; pídelo ahí o muévelo a core.");
                regla.check(clases);
            }
        }
    }

    @Test
    @DisplayName("Las api de contexto no dependen de ninguna capa ni de ningún otro contexto")
    void lasApiNoDependenDeNada() {
        noClasses().that().resideInAnyPackage(INVENTORY + ".api..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        INVENTORY + ".domain..", INVENTORY + ".application..", INVENTORY + ".infra..",
                        COMPANY + "..", SALES + "..", "org.springframework..")
                .because("La api es lo único que otros módulos pueden usar: registros, interfaces y excepciones propias.")
                .check(clases);
    }

    @Test
    @DisplayName("Ventas usa la api de inventario solo desde su infraestructura")
    void soloLaInfraDeVentasUsaLaApiDeInventario() {
        noClasses().that().resideInAnyPackage(SALES + ".domain..", SALES + ".application..")
                .should().dependOnClassesThat().resideInAnyPackage(INVENTORY + "..")
                .because("El dominio y la aplicación de ventas hablan con inventario por su puerto; el adaptador está en infra.")
                .check(clases);
    }

    @Test
    @DisplayName("Regla 4: la infraestructura no depende de la infraestructura de otro contexto")
    void infraestructurasNoSeAcoplanEntreSi() {
        List<String> infraestructuras = CONTEXTS.stream().map(contexto -> contexto + ".infra..").toList();
        for (String origen : CONTEXTS) {
            List<String> destinos = infraestructuras.stream()
                    .filter(paquete -> !paquete.startsWith(origen + "."))
                    .toList();
            ArchRule regla = noClasses().that().resideInAnyPackage(origen + ".infra..")
                    .should().dependOnClassesThat().resideInAnyPackage(destinos.toArray(String[]::new))
                    .because("Regla 4: una infraestructura no accede a la infraestructura de otro contexto.");
            regla.check(clases);
        }
    }

    @Test
    @DisplayName("Regla 4: seguridad compartida no depende de ningún contexto")
    void seguridadCompartidaNoDependeDeContextos() {
        List<String> paquetesContexto = CONTEXTS.stream().map(contexto -> contexto + "..").toList();
        noClasses().that().resideInAnyPackage(SECURITY)
                .should().dependOnClassesThat().resideInAnyPackage(paquetesContexto.toArray(String[]::new))
                .because("La seguridad compartida debe depender de contratos comunes, nunca de un contexto.")
                .check(clases);
    }

    private static void assertPackageImported(String paquete) {
        String prefijo = paquete.substring(0, paquete.length() - 2);
        boolean encontrado = false;
        for (JavaClass clase : clases) {
            String nombrePaquete = clase.getPackageName();
            if (nombrePaquete.equals(prefijo) || nombrePaquete.startsWith(prefijo + ".")) {
                encontrado = true;
                break;
            }
        }
        assertThat(encontrado)
                .as("La regla arquitectónica no sería efectiva: no se importó ninguna clase de %s", paquete)
                .isTrue();
    }
}
