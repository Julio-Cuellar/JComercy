package com.jcode.jcomercy.app;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

/**
 * Las 148 operaciones de los tres contratos OpenAPI (la línea base de F1 más la activación por cuenta dueña) y las que de
 * verdad se implementan (77) viven ahora en una sola aplicación. Esta prueba comprueba que lo que se sirve está declarado
 * en un contrato, que no se perdió ninguna de las 77, y que las operaciones de ventas siguen pidiendo el permiso de su contrato.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ContractAcrossTheMonolithIntegrationTest {

    private static final Path BASELINE = Path.of("../jcomercy-architecture/src/test/resources/baseline-contratos.tsv");

    @Autowired private RequestMappingHandlerMapping mappings;
    @Autowired private MockMvc mockMvc;

    @Test
    @DisplayName("Todo lo que la aplicación única sirve está en los contratos, y sirve las 77 operaciones que los módulos implementan")
    void everythingServedIsInTheContractsAndNothingWasLost() throws IOException {
        Set<String> contract = new TreeSet<>();
        for (String row : Files.readAllLines(BASELINE, StandardCharsets.UTF_8)) {
            String[] columns = row.split("\t");
            contract.add(columns[1] + " " + normalize(columns[2]));
        }
        Set<String> served = new TreeSet<>();
        for (RequestMappingInfo info : mappings.getHandlerMethods().keySet()) {
            if (info.getPathPatternsCondition() == null) continue;
            for (String pattern : info.getPathPatternsCondition().getPatternValues()) {
                if (!pattern.startsWith("/api/v1/")) continue;
                for (RequestMethod method : info.getMethodsCondition().getMethods()) {
                    served.add(method.name() + " " + normalize(pattern));
                }
            }
        }

        assertThat(contract).hasSize(148);
        // Lo que se sirve debe estar declarado: ninguna operación se inventó ni cambió de ruta al juntar los módulos.
        assertThat(served).as("operaciones que la aplicación sirve y ningún contrato declara").isSubsetOf(contract);
        // El contrato de company-management declara más de lo que hoy se implementa (44 de 115); las 77 operaciones
        // implementadas en los tres módulos (44 + 27 + 6) deben seguir disponibles al unirlos.
        assertThat(served).as("operaciones implementadas").hasSize(77);
    }

    @Test
    @DisplayName("Cada operación de ventas pide el permiso de su contrato: sin él, 403; con él, ya no")
    void salesOperationsAskForTheirContractPermission() throws IOException {
        String company = "cmp_contract_" + UUID.randomUUID();
        List<String> rows = Files.readAllLines(BASELINE, StandardCharsets.UTF_8).stream()
            .filter(row -> row.startsWith("sales\t") && !row.endsWith("\t-")).toList();
        assertThat(rows).hasSize(6);
        for (String row : rows) {
            String[] columns = row.split("\t");
            String path = columns[2].replaceAll("\\{companyId}|\\{publicCompanyId}", company)
                .replaceAll("\\{branchId}|\\{publicBranchId}", "br_1").replaceAll("\\{[^}]+}", UUID.randomUUID().toString());
            String without = AppTokens.bearer(company, List.of("br_1"), "sales.unrelated");
            String with = AppTokens.bearer(company, List.of("br_1"), columns[3]);
            HttpMethod method = HttpMethod.valueOf(columns[1]);

            String body = validBody(method, columns[2]);
            assertThat(status(method, path, without, body)).as(row + " sin permiso").isEqualTo(403);
            assertThat(status(method, path, with, body)).as(row + " con permiso").isNotIn(401, 403);
        }
    }

    private int status(HttpMethod method, String path, String token, String body) {
        try {
            var builder = request(method, path).header("Authorization", token)
                .header("Idempotency-Key", UUID.randomUUID().toString()).contentType("application/json").content(body);
            return mockMvc.perform(builder).andReturn().getResponse().getStatus();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    /** Spring valida el cuerpo antes de entrar al controlador: para ver el 403 del permiso la petición debe traer uno válido. */
    private static String validBody(HttpMethod method, String path) {
        String operation = method.name() + " " + normalize(path);
        return switch (operation) {
            case "PUT /api/v1/companies/{}/products/{}/price" -> "{\"amount\":10.00,\"currency\":\"MXN\"}";
            case "POST /api/v1/companies/{}/branches/{}/sales/{}/cancellation" -> "{\"reason\":\"Motivo de prueba\"}";
            case "POST /api/v1/companies/{}/branches/{}/sales" -> "{\"warehouseId\":\"" + UUID.randomUUID()
                + "\",\"lines\":[{\"productId\":\"" + UUID.randomUUID() + "\",\"quantity\":1}],"
                + "\"payments\":[{\"method\":\"CASH\",\"amount\":10}]}";
            default -> "{}";
        };
    }

    private static String normalize(String path) {
        return path.replaceAll("\\{[^}]*}", "{}");
    }
}
