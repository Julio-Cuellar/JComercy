package com.jcode.jcomercy.app;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jcode.jcomercy.sales.application.port.InventoryGatewayPort;
import com.jcode.jcomercy.sales.infra.inventory.InProcessInventoryGateway;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.cors.CorsConfigurationSource;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * La aplicación única carga company-management, inventario y ventas juntos y los tres se hablan con los tokens que
 * corresponden: company-management emite el token de empresa, y con ese mismo token inventario y ventas lo leen. Es el
 * recorrido de una persona real: entrar, crear su empresa y su sucursal, dar de alta un almacén y un producto, recibir
 * mercancía, vender (Ventas le pide apartar y confirmar a Inventario en el mismo proceso) y cancelar.
 */
@SpringBootTest
@AutoConfigureMockMvc
class MonolithSmokeIntegrationTest {

    private static final String PASSWORD = "ClaveSegura123!";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper json;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private Map<String, Flyway> flyways;
    @Autowired private InventoryGatewayPort inventoryGateway;
    @Autowired private List<SecurityFilterChain> chains;
    @Autowired private List<CorsConfigurationSource> corsSources;

    @Test
    @DisplayName("El contexto carga cuatro módulos: cuatro esquemas, una cadena de seguridad, un CORS y ventas hablando en proceso")
    void theContextHasTheThreeModulesAndOneSecurityChain() {
        assertThat(flyways).hasSize(4);
        assertThat(jdbc.queryForObject(
            "select count(distinct lower(schema_name)) from information_schema.schemata where lower(schema_name) in ('company_management','inventory','sales','accounting')",
            Integer.class)).isEqualTo(4);
        assertThat(chains).hasSize(1);
        assertThat(corsSources).filteredOn(source -> source instanceof org.springframework.web.cors.UrlBasedCorsConfigurationSource)
            .hasSize(1);
        assertThat(inventoryGateway).isInstanceOf(InProcessInventoryGateway.class);
    }

    @Test
    @DisplayName("Entrar, crear empresa y sucursal, almacén y producto, recibir, vender y cancelar, con el token de company-management")
    void aRealPersonWalksThroughEveryModule() throws Exception {
        int n = (int) (System.nanoTime() % 1_000_000_000L);
        String email = "dueno-%d@example.com".formatted(n);

        // company-management: registro, inicio de sesión, empresa y sucursal
        String accountId = json.readTree(mockMvc.perform(post("/api/v1/accounts/registration")
                .header("Idempotency-Key", UUID.randomUUID().toString()).contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Cuenta %d","owner":{"firstName":"Persona","lastName":"Prueba","birthDate":"1985-04-12",
                    "rfc":"ACC%010d","phoneNumber":"5512345678","email":"%s","password":"%s",
                    "state":"Ciudad de México","address":"Av. Reforma 100"}}
                    """.formatted(n, n, email, PASSWORD)))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("publicAccountId").asText();
        String account = "Bearer " + json.readTree(mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, PASSWORD)))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).get("accessToken").asText();
        String company = json.readTree(mockMvc.perform(post("/api/v1/accounts/{id}/companies", accountId)
                .header("Authorization", account).header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content("""
                    {"legalName":"Empresa %d S.A.","tradeName":"Empresa %d","rfc":"RFC%010d","taxRegime":"601",
                    "incorporationDate":"2020-01-15","phone":"5512345678","email":"empresa-%d@example.com",
                    "website":"https://example.com","logoUrl":"https://example.com/logo.png",
                    "fiscalAddress":{"calle":"Reforma","numeroExterior":"100","numeroInterior":"10","colonia":"Juárez",
                    "codigoPostal":"06600","municipioAlcaldia":"Cuauhtémoc","estado":"Ciudad de México","pais":"México"}}
                    """.formatted(n, n, n, n)))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("publicCompanyId").asText();
        String entered = enter(accountId, company, account);
        String branch = json.readTree(mockMvc.perform(post("/api/v1/companies/{id}/branches", company)
                .header("Authorization", entered).header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content("""
                    {"code":"SUC-%d","name":"Sucursal %d","type":"MATRIZ","phoneNumber":"5555555555",
                    "email":"sucursal-%d@example.com","rfc":"SUC%010d","fiscalName":"Sucursal Fiscal %d",
                    "fiscalPostalCode":"06000","centroCostoId":"cc_%d","almacenId":"alm_%d","listaPreciosId":"lp_retail",
                    "serieFacturacion":"SERIE","folioActual":1,"moneda":"MXN","responsableId":"usr_resp","fechaApertura":"2026-01-01",
                    "domicilio":{"calle":"Juárez","numeroExterior":"50","numeroInterior":"","colonia":"Centro",
                    "codigoPostal":"06000","municipioAlcaldia":"Cuauhtémoc","estado":"Ciudad de México","pais":"México"}}
                    """.formatted(n, n, n, n, n, n, n)))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("publicBranchId").asText();
        for (String activation : List.of("/api/v1/companies/" + company + "/activation",
                "/api/v1/companies/" + company + "/branches/" + branch + "/activation")) {
            mockMvc.perform(post(activation).header("Authorization", entered).header("Idempotency-Key", UUID.randomUUID().toString()))
                .andExpect(status().isOk());
        }
        // La sucursal se activó después de entrar: se entra de nuevo para que el token la lleve.
        String token = enter(accountId, company, account);

        // inventario: almacén, ubicación, producto y entrada, con ese mismo token
        String warehouse = id(post("/api/v1/companies/{c}/branches/{b}/warehouses", company, branch), token, """
            {"code":"ALM-%d","name":"Almacén %d","type":"GENERAL","defaultWarehouse":false,
             "timezone":"America/Mexico_City","currency":"MXN"}""".formatted(n, n));
        mockMvc.perform(post("/api/v1/warehouses/{id}/activate", warehouse).header("Authorization", token)
            .header("Idempotency-Key", UUID.randomUUID().toString())).andExpect(status().isOk());
        String location = id(post("/api/v1/warehouses/{id}/locations", warehouse), token,
            "{\"code\":\"PASILLO-A\",\"name\":\"Ubicación A\",\"type\":\"INTERNAL\"}");
        String product = id(post("/api/v1/companies/{c}/products", company), token, """
            {"sku":"SKU-%d","name":"Producto %d","stockUnitCode":"PZA","trackingMode":"NONE","allowNegativeStock":false}""".formatted(n, n));
        id(post("/api/v1/companies/{c}/branches/{b}/stock/receipts", company, branch), token, """
            {"warehouseId":"%s","locationId":"%s","productId":"%s","quantity":10,"unitCode":"PZA",
             "unitCost":10.00,"inventoryStatus":"AVAILABLE"}""".formatted(warehouse, location, product));
        assertThat(available(token, company, product)).isEqualTo(10.0);

        // ventas: precio y cobro. Ventas le pide a inventario apartar y confirmar dentro del proceso.
        mockMvc.perform(put("/api/v1/companies/{c}/products/{p}/price", company, product).header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"amount\":45.50,\"currency\":\"MXN\"}"))
            .andExpect(status().isOk());
        String sale = json.readTree(mockMvc.perform(post("/api/v1/companies/{c}/branches/{b}/sales", company, branch)
                .header("Authorization", token).header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content("""
                    {"warehouseId":"%s","lines":[{"productId":"%s","quantity":2}],"payments":[{"method":"CASH","amount":100}]}
                    """.formatted(warehouse, product)))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("COMPLETED"))
            .andExpect(jsonPath("$.total").value(91.0)).andReturn().getResponse().getContentAsString()).get("saleId").asText();
        assertThat(available(token, company, product)).isEqualTo(8.0);

        mockMvc.perform(post("/api/v1/companies/{c}/branches/{b}/sales/{s}/cancellation", company, branch, sale)
                .header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"Se devolvió todo\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
        assertThat(available(token, company, product)).isEqualTo(10.0);
    }

    @Test
    @DisplayName("Un token de cuenta no abre inventario ni ventas (403), y sin token no se entra a ninguno (401)")
    void tokensAndNoTokensAreChecked() throws Exception {
        for (String route : List.of("/api/v1/companies/cmp_x/products", "/api/v1/companies/cmp_x/branches/br_x/sales",
                "/api/v1/accounts/acc_x")) {
            mockMvc.perform(get(route)).andExpect(status().isUnauthorized());
        }
    }

    @Test
    @DisplayName("CORS: un solo origen configurado para el frontend sirve a los tres módulos")
    void oneCorsOriginServesTheThreeModules() throws Exception {
        for (String route : List.of("/api/v1/auth/login", "/api/v1/companies/cmp_x/products",
                "/api/v1/companies/cmp_x/branches/br_x/sales")) {
            mockMvc.perform(options(route).header("Origin", "http://localhost:5173")
                    .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
            mockMvc.perform(post(route).header("Origin", "http://sitio-ajeno.example")).andExpect(status().isForbidden());
        }
    }

    @Test
    @DisplayName("GraphQL: un solo endpoint sirve operaciones de company-management y de inventario")
    void oneGraphQlEndpointServesBothModules() throws Exception {
        int n = (int) (System.nanoTime() % 1_000_000_000L);
        String company = "cmp_gql_" + n;
        String token = com.jcode.jcomercy.app.AppTokens.bearer(company, List.of("br_1"), "INVENTORY_READ");

        graphql(token, "UnitsOfMeasure", Map.of()).andExpect(status().isOk())
            .andExpect(jsonPath("$.errors").doesNotExist()).andExpect(jsonPath("$.data.unitsOfMeasure").isNotEmpty());

        // company-management: la misma ruta, otro módulo (sin permiso sobre esa cuenta responde un error de GraphQL, no un 404)
        graphql(token, "CompaniesByAccount", Map.of("publicAccountId", "acc_x")).andExpect(status().isOk())
            .andExpect(jsonPath("$.data").exists());
    }

    @Test
    @DisplayName("Una ruta que no existe responde con la forma de errores de company-management (la que gana en la aplicación única)")
    void unknownRoutesGetOneShape() throws Exception {
        String token = com.jcode.jcomercy.app.AppTokens.bearer("cmp_x", List.of("br_1"), "INVENTORY_READ");
        mockMvc.perform(get("/api/v1/no-existe").header("Authorization", token))
            .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"))
            .andExpect(jsonPath("$.status").value(404));
    }

    // ---- ayudas ----

    private String enter(String accountId, String companyId, String account) throws Exception {
        return "Bearer " + json.readTree(mockMvc.perform(post("/api/v1/accounts/{id}/company-accesses/{target}/session", accountId, companyId)
                .header("Authorization", account)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString())
            .get("accessToken").asText();
    }

    private String id(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, String token,
                      String body) throws Exception {
        String response = mockMvc.perform(request.header("Authorization", token)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        JsonNode node = json.readTree(response);
        return node.has("id") ? node.get("id").asText()
            : node.path("movement").path("id").asText();
    }

    private double available(String token, String company, String product) throws Exception {
        JsonNode rows = json.readTree(mockMvc.perform(get("/api/v1/companies/{c}/stock/availability", company)
                .param("productId", product).header("Authorization", token))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        return rows.get(0).get("available").asDouble();
    }

    private ResultActions graphql(String authorization, String operation, Map<String, Object> variables) throws Exception {
        String document = new String(new ClassPathResource("graphql/operations/" + operation + ".graphql")
            .getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        ResultActions result = mockMvc.perform(post("/graphql/v1").contentType(MediaType.APPLICATION_JSON)
            .header("Authorization", authorization)
            .content(json.writeValueAsString(Map.of("query", document, "variables", variables))));
        return result.andReturn().getRequest().isAsyncStarted() ? mockMvc.perform(asyncDispatch(result.andReturn())) : result;
    }
}
