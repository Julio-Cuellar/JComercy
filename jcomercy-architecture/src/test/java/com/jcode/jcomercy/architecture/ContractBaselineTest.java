package com.jcode.jcomercy.architecture;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

import static org.assertj.core.api.Assertions.assertThat;

class ContractBaselineTest {
    private static final int OPERACIONES_ESPERADAS = 149;
    private static final Map<String, Path> CONTRATOS = new LinkedHashMap<>();

    static {
        CONTRATOS.put("company-management", Path.of("../documentacion/openapi-company-management-v1.yaml"));
        CONTRATOS.put("inventory", Path.of("../documentacion/openapi-inventory-v1.yaml"));
        CONTRATOS.put("sales", Path.of("../documentacion/openapi-sales-v1.yaml"));
    }

    @Test
    @DisplayName("La línea base conserva las 149 operaciones y sus permisos")
    void contratosCoincidenConLaLineaBase() throws IOException {
        List<String> contratoActual = leerOperaciones();
        List<String> lineaBase = Files.readAllLines(
                Path.of("src/test/resources/baseline-contratos.tsv"), StandardCharsets.UTF_8);

        Set<String> filasActuales = new TreeSet<>(contratoActual);
        Set<String> filasBase = new TreeSet<>(lineaBase);
        Set<String> faltanEnLineaBase = new TreeSet<>(filasActuales);
        faltanEnLineaBase.removeAll(filasBase);
        Set<String> sobranEnLineaBase = new TreeSet<>(filasBase);
        sobranEnLineaBase.removeAll(filasActuales);

        List<String> problemas = new ArrayList<>();
        if (contratoActual.size() != OPERACIONES_ESPERADAS) {
            problemas.add("Los OpenAPI contienen " + contratoActual.size() + " operaciones; se esperaban "
                    + OPERACIONES_ESPERADAS + ".");
        }
        if (lineaBase.size() != OPERACIONES_ESPERADAS) {
            problemas.add("La línea base contiene " + lineaBase.size() + " filas; se esperaban "
                    + OPERACIONES_ESPERADAS + ".");
        }
        if (!faltanEnLineaBase.isEmpty()) {
            problemas.add("Faltan en la línea base (están en el contrato actual):\n  "
                    + String.join("\n  ", faltanEnLineaBase));
        }
        if (!sobranEnLineaBase.isEmpty()) {
            problemas.add("Sobran en la línea base (ya no están en el contrato actual):\n  "
                    + String.join("\n  ", sobranEnLineaBase));
        }

        assertThat(problemas)
                .as("La línea base de contratos debe actualizarse deliberadamente junto con los OpenAPI")
                .isEmpty();
    }

    private static List<String> leerOperaciones() throws IOException {
        List<String> filas = new ArrayList<>();
        Yaml yaml = new Yaml(new SafeConstructor(new LoaderOptions()));
        for (Map.Entry<String, Path> contrato : CONTRATOS.entrySet()) {
            try (InputStream entrada = Files.newInputStream(contrato.getValue())) {
                Map<?, ?> documento = asMap(yaml.load(entrada));
                Map<?, ?> rutas = asMap(documento.get("paths"));
                for (Map.Entry<?, ?> ruta : rutas.entrySet()) {
                    Map<?, ?> operaciones = asMap(ruta.getValue());
                    for (String metodo : List.of("get", "post", "put", "patch", "delete")) {
                        Object valorOperacion = operaciones.get(metodo);
                        if (valorOperacion == null) {
                            continue;
                        }
                        Map<?, ?> operacion = asMap(valorOperacion);
                        Object permiso = operacion.get("x-required-permission");
                        filas.add(contrato.getKey() + "\t" + metodo.toUpperCase() + "\t" + ruta.getKey()
                                + "\t" + (permiso == null ? "-" : permiso));
                    }
                }
            }
        }
        filas.sort(String::compareTo);
        return filas;
    }

    private static Map<?, ?> asMap(Object valor) {
        if (!(valor instanceof Map<?, ?> mapa)) {
            throw new IllegalStateException("El OpenAPI tiene una estructura YAML inesperada.");
        }
        return mapa;
    }
}
