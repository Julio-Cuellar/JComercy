package com.jcode.jcomercy.inventory.infra;

import com.jayway.jsonpath.JsonPath;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Entradas, salidas y ajustes piden la ubicación donde queda la mercancía. Para elegirla hay que poder ver las
 * ubicaciones de un almacén: {@code GET /warehouses/{id}/locations}.
 */
@SpringBootTest
@AutoConfigureMockMvc
class WarehouseLocationListIntegrationTest {

    private static final String COMPANY = "cmp_locations_100";
    private static final String BRANCH = "br_locations_100";
    private static final String SECRET = "local-only-change-me-012345678901234567890123456789";
    private static final AtomicInteger SEQ = new AtomicInteger();

    @Autowired private MockMvc mockMvc;

    private String owner;
    private String warehouse;

    @BeforeEach
    void anActiveWarehouse() throws Exception {
        owner = tokenWith("*", COMPANY, BRANCH);
        warehouse = activeWarehouse();
    }

    @Test
    @DisplayName("Lista las ubicaciones del almacén, ordenadas por código y sin las de otro almacén")
    void listsTheLocationsOfTheWarehouseSortedByCodeAndNoOthers() throws Exception {
        String otherWarehouse = activeWarehouse();
        int n = SEQ.incrementAndGet();
        String second = location(warehouse, "B-ESTANTE-" + n, "Estante B");
        String first = location(warehouse, "A-PASILLO-" + n, "Pasillo A");
        location(otherWarehouse, "C-AJENA-" + n, "De otro almacén");

        mockMvc.perform(get("/api/v1/warehouses/{id}/locations", warehouse).header("Authorization", owner))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)))
            .andExpect(jsonPath("$[0].id").value(first))
            .andExpect(jsonPath("$[0].code").value("A-PASILLO-" + n))
            .andExpect(jsonPath("$[0].name").value("Pasillo A"))
            .andExpect(jsonPath("$[0].status").value("ACTIVE"))
            .andExpect(jsonPath("$[0].warehouseId").value(warehouse))
            .andExpect(jsonPath("$[1].id").value(second));
    }

    @Test
    @DisplayName("Un almacén sin ubicaciones responde una lista vacía, no un error")
    void aWarehouseWithoutLocationsRespondsAnEmptyList() throws Exception {
        mockMvc.perform(get("/api/v1/warehouses/{id}/locations", warehouse).header("Authorization", owner))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    @DisplayName("La ubicación de la lista sirve para recibir mercancía")
    void aListedLocationCanReceiveStock() throws Exception {
        location(warehouse, "RECIBO-" + SEQ.incrementAndGet(), "Recibo");
        String listed = JsonPath.read(mockMvc.perform(get("/api/v1/warehouses/{id}/locations", warehouse)
                .header("Authorization", owner)).andReturn().getResponse().getContentAsString(), "$[0].id");
        String product = JsonPath.read(create(owner, "/api/v1/companies/" + COMPANY + "/products", """
            {"sku":"LOC-SKU-%d","name":"Producto ubicaciones","stockUnitCode":"PZA","trackingMode":"NONE",
             "allowNegativeStock":false}
            """.formatted(SEQ.incrementAndGet())), "$.id");

        create(owner, "/api/v1/companies/" + COMPANY + "/branches/" + BRANCH + "/stock/receipts", """
            {"warehouseId":"%s","locationId":"%s","productId":"%s","quantity":5,"unitCode":"PZA",
             "unitCost":10.00,"inventoryStatus":"AVAILABLE"}
            """.formatted(warehouse, listed, product));
    }

    @Test
    @DisplayName("Guarda el tipo físico y mantiene las ubicaciones previas como almacenamiento")
    void storesLocationKindAndDefaultsLegacyRequestsToStorage() throws Exception {
        int n = SEQ.incrementAndGet();
        String section = JsonPath.read(create(owner, "/api/v1/warehouses/" + warehouse + "/locations",
            "{\"code\":\"SEC-%d\",\"name\":\"Sección\",\"type\":\"INTERNAL\",\"kind\":\"SECTION\"}".formatted(n)), "$.id");
        String storage = location(warehouse, "ALM-" + n, "Espacio de guardado");

        mockMvc.perform(get("/api/v1/warehouses/{id}/locations", warehouse).header("Authorization", owner))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.id == '%s')].kind".formatted(section)).value("SECTION"))
            .andExpect(jsonPath("$[?(@.id == '%s')].kind".formatted(storage)).value("STORAGE"));
    }

    @Test
    @DisplayName("Quien puede leer o administrar almacenes las ve")
    void whoCanReadOrManageWarehousesSeesThem() throws Exception {
        list(tokenWith("inventory.warehouses.read", COMPANY, BRANCH)).andExpect(status().isOk());
        list(tokenWith("inventory.warehouses.manage", COMPANY, BRANCH)).andExpect(status().isOk());
    }

    @Test
    @DisplayName("Sin permiso de almacenes no se ven: ni con solo existencias ni con solo apartar")
    void withoutWarehousePermissionTheyAreNotVisible() throws Exception {
        list(tokenWith("inventory.stock.read", COMPANY, BRANCH)).andExpect(status().isForbidden());
        list(tokenWith("inventory.reservations.write", COMPANY, BRANCH)).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Un token de otra empresa o de otra sucursal no ve las ubicaciones")
    void aTokenOfAnotherCompanyOrBranchDoesNotSeeThem() throws Exception {
        list(tokenWith("inventory.warehouses.read", "cmp_otra_100", BRANCH)).andExpect(status().isForbidden());
        list(tokenWith("inventory.warehouses.read", COMPANY, "br_otra_100")).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Un almacén que no existe responde 404")
    void aWarehouseThatDoesNotExistRespondsNotFound() throws Exception {
        mockMvc.perform(get("/api/v1/warehouses/{id}/locations", UUID.randomUUID()).header("Authorization", owner))
            .andExpect(status().isNotFound());
    }

    // ---- Ayudas ----

    private ResultActions list(String token) throws Exception {
        return mockMvc.perform(get("/api/v1/warehouses/{id}/locations", warehouse).header("Authorization", token));
    }

    private String activeWarehouse() throws Exception {
        int n = SEQ.incrementAndGet();
        String id = JsonPath.read(create(owner, "/api/v1/companies/" + COMPANY + "/branches/" + BRANCH + "/warehouses", """
            {"code":"ALM-LOC-%d","name":"Almacén ubicaciones %d","type":"GENERAL","defaultWarehouse":false,
             "timezone":"America/Mexico_City","currency":"MXN"}
            """.formatted(n, n)), "$.id");
        mockMvc.perform(post("/api/v1/warehouses/{id}/activate", id).header("Authorization", owner)
            .header("Idempotency-Key", UUID.randomUUID().toString())).andExpect(status().isOk());
        return id;
    }

    private String location(String warehouseId, String code, String name) throws Exception {
        return JsonPath.read(create(owner, "/api/v1/warehouses/" + warehouseId + "/locations",
            "{\"code\":\"%s\",\"name\":\"%s\",\"type\":\"INTERNAL\"}".formatted(code, name)), "$.id");
    }

    private String create(String token, String url, String body) throws Exception {
        return mockMvc.perform(post(url).header("Authorization", token).header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    private static String tokenWith(String permissions, String company, String branch) {
        SecretKey key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
        return "Bearer " + Jwts.builder()
            .subject("usuario-locations-100")
            .issuer("jcomercy")
            .claim("companyIds", List.of(company))
            .claim("branchIds", List.of(branch))
            .claim("permissions", permissions)
            .expiration(new Date(System.currentTimeMillis() + 3600_000))
            .signWith(key)
            .compact();
    }
}
