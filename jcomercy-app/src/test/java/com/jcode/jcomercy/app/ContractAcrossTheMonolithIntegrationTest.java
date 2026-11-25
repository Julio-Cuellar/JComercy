package com.jcode.jcomercy.app;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Map;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import org.yaml.snakeyaml.Yaml;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

/**
 * Las 149 operaciones de los tres contratos OpenAPI y las que de verdad se implementan (80) viven ahora en una sola aplicación.
 * Esta prueba comprueba que lo que se sirve está declarado, que no se perdió ninguna y que ventas pide su permiso contractual.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ContractAcrossTheMonolithIntegrationTest {

    private static final List<String> CONTRACTS = List.of("static/openapi-company-management-v1.yaml",
        "static/openapi-inventory-v1.yaml", "static/openapi-sales-v1.yaml");

    @Autowired private RequestMappingHandlerMapping mappings;
    @Autowired private MockMvc mockMvc;

    @Test
    @DisplayName("Todo lo que la aplicación única sirve está en los contratos, y sirve las 80 operaciones que los módulos implementan")
    void everythingServedIsInTheContractsAndNothingWasLost() throws IOException {
        Set<String> contract = contractOperations();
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

        assertThat(contract).hasSize(149);
        // Lo que se sirve debe estar declarado: ninguna operación se inventó ni cambió de ruta al juntar los módulos.
        assertThat(served).as("operaciones que la aplicación sirve y ningún contrato declara").isSubsetOf(contract);
        assertThat(served).as("operaciones implementadas").hasSize(80);
        assertThat(contract).contains("POST /api/v1/accounts/{}/company-onboarding");
    }

    @Test
    @DisplayName("Cada operación de ventas pide el permiso de su contrato: sin él, 403; con él, ya no")
    void salesOperationsAskForTheirContractPermission() throws IOException {
        String company = "cmp_contract_" + UUID.randomUUID();
        List<ContractOperation> rows = contractFile(CONTRACTS.get(2));
        rows = rows.stream().filter(row -> row.permission() != null && !row.permission().isBlank()).toList();
        assertThat(rows).hasSize(6);
        for (ContractOperation row : rows) {
            String path = row.path().replaceAll("\\{companyId}|\\{publicCompanyId}", company)
                .replaceAll("\\{branchId}|\\{publicBranchId}", "br_1").replaceAll("\\{[^}]+}", UUID.randomUUID().toString());
            String without = AppTokens.bearer(company, List.of("br_1"), "sales.unrelated");
            String with = AppTokens.bearer(company, List.of("br_1"), row.permission());
            HttpMethod method = HttpMethod.valueOf(row.method());

            String body = validBody(method, row.path());
            assertThat(status(method, path, without, body)).as(row.path() + " sin permiso").isEqualTo(403);
            assertThat(status(method, path, with, body)).as(row.path() + " con permiso").isNotIn(401, 403);
        }
    }

    private Set<String> contractOperations() throws IOException {
        Set<String> operations = new TreeSet<>();
        for (String contract : CONTRACTS) {
            for (ContractOperation operation : contractFile(contract)) {
                operations.add(operation.method() + " " + normalize(operation.path()));
            }
        }
        return operations;
    }

    @SuppressWarnings("unchecked")
    private List<ContractOperation> contractFile(String resource) throws IOException {
        try (InputStream input = new ClassPathResource(resource).getInputStream()) {
            Map<String, Object> spec = new Yaml().load(input);
            Map<String, Object> paths = (Map<String, Object>) spec.get("paths");
            List<ContractOperation> result = new ArrayList<>();
            paths.forEach((path, item) -> ((Map<String, Object>) item).forEach((method, node) -> {
                if (Set.of("get", "post", "put", "patch", "delete").contains(method)) {
                    Map<String, Object> operation = (Map<String, Object>) node;
                    result.add(new ContractOperation(method.toUpperCase(), path,
                        (String) operation.get("x-required-permission")));
                }
            }));
            return result;
        }
    }

    private record ContractOperation(String method, String path, String permission) { }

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
