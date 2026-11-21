package com.jcode.jcomercy.inventory.infra;

import com.jayway.jsonpath.JsonPath;
import com.jcode.jcomercy.inventory.api.InventoryCaller;
import com.jcode.jcomercy.inventory.api.InventoryFacade;
import com.jcode.jcomercy.inventory.api.InventoryFacadeException;
import com.jcode.jcomercy.inventory.api.InventoryFacadeException.Kind;
import com.jcode.jcomercy.inventory.api.StockReferenceRequest;
import com.jcode.jcomercy.inventory.api.StockReservationRequest;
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

import javax.crypto.SecretKey;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * La API de inventario para otros módulos ({@link InventoryFacade}), probada contra los servicios reales: hace lo mismo
 * que las rutas REST de reservas y devoluciones. Revisa los permisos con el token de quien llama, reconoce una operación
 * repetida por su llave y su cuerpo, y traduce cada falla de negocio al tipo que el módulo de ventas ya sabe manejar.
 */
@SpringBootTest
@AutoConfigureMockMvc
class InventoryFacadeIntegrationTest {

    private static final String COMPANY = "cmp_facade_1";
    private static final String BRANCH = "br_facade_1";
    private static final String ACTOR = "user-facade-1";
    private static final String SECRET = "local-only-change-me-012345678901234567890123456789";
    private static final AtomicInteger SEQ = new AtomicInteger();
    /** El plazo lo fija quien llama una vez: un reintento con la misma llave lleva el mismo cuerpo. */
    private static final Instant DEADLINE = Instant.now().plusSeconds(3600);

    @Autowired private MockMvc mockMvc;
    @Autowired private InventoryFacade facade;

    private InventoryCaller seller;
    private String restToken;

    @BeforeEach
    void setUp() {
        restToken = tokenFor(COMPANY, "INVENTORY_WRITE INVENTORY_READ");
        seller = caller(restToken);
    }

    @Test
    @DisplayName("Apartar, confirmar y devolver dejan el mismo saldo que las rutas REST")
    void reserveCommitAndReturnLeaveTheSameBalanceAsRest() throws Exception {
        var f = fixture("10");

        facade.reserve(seller, reservation(f, "2", "FAC-1:1", "llave-fac-1"));
        assertThat(availableFor(f)).isEqualByComparingTo("8");

        facade.commit(seller, reference("FAC-1:1", null, "llave-fac-1-commit"));
        assertThat(availableFor(f)).isEqualByComparingTo("8");

        facade.returnStock(seller, reference("FAC-1:1", "Venta cancelada", "llave-fac-1-return"));
        assertThat(availableFor(f)).isEqualByComparingTo("10");
    }

    @Test
    @DisplayName("Liberar devuelve lo apartado")
    void releaseGivesTheStockBack() throws Exception {
        var f = fixture("10");
        facade.reserve(seller, reservation(f, "3", "FAC-2:1", "llave-fac-2"));

        facade.release(seller, reference("FAC-2:1", "Pago inválido", "llave-fac-2-release"));

        assertThat(availableFor(f)).isEqualByComparingTo("10");
    }

    @Test
    @DisplayName("Un producto se lee con el token; uno desconocido da vacío; sin permiso de lectura, prohibido")
    void findProductChecksPermissions() throws Exception {
        var f = fixture("10");

        var found = facade.findProduct(seller, UUID.fromString(f.productId)).orElseThrow();
        assertThat(found.id().toString()).isEqualTo(f.productId);
        assertThat(found.companyId()).isEqualTo(COMPANY);
        assertThat(found.stockUnitCode()).isEqualTo("PZA");
        assertThat(found.status()).isEqualTo("ACTIVE");

        assertThat(facade.findProduct(seller, UUID.randomUUID())).isEmpty();

        var other = caller(tokenFor("cmp_facade_otra", "INVENTORY_WRITE INVENTORY_READ"));
        assertThatThrownBy(() -> facade.findProduct(other, UUID.fromString(f.productId)))
            .isInstanceOfSatisfying(InventoryFacadeException.class, e -> assertThat(e.kind()).isEqualTo(Kind.FORBIDDEN));
    }

    @Test
    @DisplayName("Sin permiso de escritura o desde otra empresa se rechaza como prohibido y no se toca el stock")
    void forbiddenCallersDoNotTouchTheStock() throws Exception {
        var f = fixture("10");
        var readOnly = caller(tokenFor(COMPANY, "INVENTORY_READ"));
        var otherCompany = caller(tokenFor("cmp_facade_otra", "INVENTORY_WRITE INVENTORY_READ"));
        var anonymous = new InventoryCaller(null, "cor_x");

        for (InventoryCaller denied : List.of(readOnly, otherCompany, anonymous)) {
            assertThatThrownBy(() -> facade.reserve(denied, reservation(f, "1", "FAC-3:1", "llave-fac-3")))
                .isInstanceOfSatisfying(InventoryFacadeException.class, e -> assertThat(e.kind()).isEqualTo(Kind.FORBIDDEN));
        }
        assertThat(availableFor(f)).isEqualByComparingTo("10");
    }

    @Test
    @DisplayName("Quien solo puede apartar (reservations.write) aparta, libera y confirma, pero no devuelve stock")
    void theNarrowPermissionOfTheSellerIsEnough() throws Exception {
        var f = fixture("10");
        var cashier = caller(tokenFor(COMPANY, "inventory.reservations.write inventory.products.read"));

        facade.reserve(cashier, reservation(f, "2", "FAC-4:1", "llave-fac-4"));
        facade.commit(cashier, reference("FAC-4:1", null, "llave-fac-4-commit"));

        assertThatThrownBy(() -> facade.returnStock(cashier, reference("FAC-4:1", "x", "llave-fac-4-return")))
            .isInstanceOfSatisfying(InventoryFacadeException.class, e -> assertThat(e.kind()).isEqualTo(Kind.FORBIDDEN));
        assertThat(availableFor(f)).isEqualByComparingTo("8");
    }

    @Test
    @DisplayName("Si no alcanza el stock, falta de stock; una referencia desconocida, no encontrada")
    void businessFailuresAreTranslated() throws Exception {
        var f = fixture("1");

        assertThatThrownBy(() -> facade.reserve(seller, reservation(f, "5", "FAC-5:1", "llave-fac-5")))
            .isInstanceOfSatisfying(InventoryFacadeException.class, e -> assertThat(e.kind()).isEqualTo(Kind.INSUFFICIENT_STOCK));

        assertThatThrownBy(() -> facade.commit(seller, reference("NO-EXISTE:1", null, "llave-fac-5-commit")))
            .isInstanceOfSatisfying(InventoryFacadeException.class, e -> {
                assertThat(e.kind()).isEqualTo(Kind.NOT_FOUND);
                assertThat(e.getMessage()).isNotBlank();
            });
    }

    @Test
    @DisplayName("Repetir la llave con el mismo cuerpo no repite el efecto; con otro cuerpo se rechaza")
    void idempotencyByKeyAndBody() throws Exception {
        var f = fixture("100");

        facade.reserve(seller, reservation(f, "2", "FAC-6:1", "llave-fac-6"));
        facade.reserve(seller, reservation(f, "2.0000", "FAC-6:1", "llave-fac-6"));
        facade.reserve(seller, reservation(f, "2.00", "FAC-6:1", "llave-fac-6"));
        assertThat(availableFor(f)).isEqualByComparingTo("98");

        assertThatThrownBy(() -> facade.reserve(seller, reservation(f, "3", "FAC-6:1", "llave-fac-6")))
            .isInstanceOfSatisfying(InventoryFacadeException.class, e -> assertThat(e.kind()).isEqualTo(Kind.REJECTED));
        assertThat(availableFor(f)).isEqualByComparingTo("98");

        // Una falla de negocio también se recuerda: repetir la confirmación de lo que no existe sigue siendo no encontrado.
        for (int i = 0; i < 2; i++) {
            assertThatThrownBy(() -> facade.commit(seller, reference("NO-EXISTE:2", null, "llave-fac-6-commit")))
                .isInstanceOfSatisfying(InventoryFacadeException.class, e -> assertThat(e.kind()).isEqualTo(Kind.NOT_FOUND));
        }
    }

    // ---- ayudas ----

    private record Fixture(String warehouseId, String productId) { }

    private static StockReservationRequest reservation(Fixture f, String quantity, String referenceId, String key) {
        return new StockReservationRequest(COMPANY, BRANCH, UUID.fromString(f.warehouseId), UUID.fromString(f.productId),
            new BigDecimal(quantity), "PZA", "SALE", referenceId, DEADLINE, key);
    }

    private static StockReferenceRequest reference(String referenceId, String reason, String key) {
        return new StockReferenceRequest(COMPANY, BRANCH, "SALE", referenceId, reason, key);
    }

    private static InventoryCaller caller(String bearer) {
        return new InventoryCaller(bearer, "cor_facade_test");
    }

    private Fixture fixture(String stock) throws Exception {
        int n = SEQ.incrementAndGet();
        String warehouse = JsonPath.read(createOk("/api/v1/companies/" + COMPANY + "/branches/" + BRANCH + "/warehouses",
            """
            {"code":"ALM-FAC-%d","name":"Almacén facade %d","type":"GENERAL","defaultWarehouse":false,
             "timezone":"America/Mexico_City","currency":"MXN"}
            """.formatted(n, n)), "$.id");
        mockMvc.perform(post("/api/v1/warehouses/{id}/activate", warehouse)
                .header("Authorization", restToken).header("Idempotency-Key", UUID.randomUUID().toString()))
            .andExpect(status().isOk());
        String location = JsonPath.read(createOk("/api/v1/warehouses/" + warehouse + "/locations",
            "{\"code\":\"PASILLO-A\",\"name\":\"Ubicación A\",\"type\":\"INTERNAL\"}"), "$.id");
        String product = JsonPath.read(createOk("/api/v1/companies/" + COMPANY + "/products",
            """
            {"sku":"FAC-SKU-%d","name":"Producto facade %d","stockUnitCode":"PZA","trackingMode":"NONE",
             "allowNegativeStock":false}
            """.formatted(n, n)), "$.id");
        createOk("/api/v1/companies/" + COMPANY + "/branches/" + BRANCH + "/stock/receipts",
            """
            {"warehouseId":"%s","locationId":"%s","productId":"%s","quantity":%s,"unitCode":"PZA",
             "unitCost":10.00,"inventoryStatus":"AVAILABLE"}
            """.formatted(warehouse, location, product, stock));
        return new Fixture(warehouse, product);
    }

    private String createOk(String url, String body) throws Exception {
        return mockMvc.perform(post(url).header("Authorization", restToken)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated())
            .andReturn().getResponse().getContentAsString();
    }

    private BigDecimal availableFor(Fixture f) throws Exception {
        String body = mockMvc.perform(get("/api/v1/companies/{c}/stock/availability", COMPANY)
                .param("productId", f.productId).header("Authorization", restToken))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        List<Number> values = JsonPath.read(body, "$[?(@.warehouseId=='" + f.warehouseId + "')].available");
        return new BigDecimal(values.get(0).toString());
    }

    private static String tokenFor(String companyId, String permissions) {
        SecretKey key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
        return "Bearer " + Jwts.builder()
            .subject(ACTOR)
            .issuer("jcomercy")
            .claim("companyIds", List.of(companyId))
            .claim("branchIds", List.of(BRANCH))
            .claim("permissions", permissions)
            .expiration(new Date(System.currentTimeMillis() + 3600_000))
            .signWith(key)
            .compact();
    }
}
