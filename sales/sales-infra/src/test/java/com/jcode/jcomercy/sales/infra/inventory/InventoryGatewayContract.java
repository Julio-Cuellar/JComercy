package com.jcode.jcomercy.sales.infra.inventory;

import com.jcode.jcomercy.sales.application.exception.InsufficientStockException;
import com.jcode.jcomercy.sales.application.exception.InventoryRejectedException;
import com.jcode.jcomercy.sales.application.exception.InventoryUnavailableException;
import com.jcode.jcomercy.sales.application.port.InventoryGatewayPort;
import com.jcode.jcomercy.sales.application.port.InventoryGatewayPort.Caller;
import com.jcode.jcomercy.sales.application.port.InventoryGatewayPort.ProductInfo;
import com.jcode.jcomercy.sales.application.port.InventoryGatewayPort.StockReference;
import com.jcode.jcomercy.sales.application.port.InventoryGatewayPort.StockReservation;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Lo que Ventas espera de Inventario, sin importar cómo le hable: por HTTP o dentro del mismo proceso. Es la batería de
 * {@code HttpInventoryGatewayIntegrationTest} que no depende del transporte (encabezados, cuerpos escritos, tiempos de
 * espera), escrita una vez y corrida contra cada implementación de {@link InventoryGatewayPort}. Cada subclase aporta su
 * inventario de mentira y la forma de hacerlo fallar.
 */
abstract class InventoryGatewayContract {

    static final Caller CALLER = new Caller("Bearer token-de-la-cajera", "cor_test_1");
    private static final UUID WAREHOUSE = UUID.fromString("00000000-0000-0000-0000-00000000aaaa");

    /** La implementación bajo prueba, apuntando al inventario de mentira de la subclase. */
    protected abstract InventoryGatewayPort gateway();

    protected abstract void product(UUID id, String companyId, String sku, String name, String stock);

    protected abstract BigDecimal available(UUID id);

    /** La consulta de un producto responde con ese estado de error (403, 500...). */
    protected abstract void failProductLookup(int status);

    /** Apartar responde con ese estado de error (403, 404, 409, 422, 503...). */
    protected abstract void failReservations(int status);

    /** Todo responde con ese estado de error, como un inventario caído. */
    protected abstract void failEverything(int status);

    /** Quita todos los fallos provocados. */
    protected abstract void heal();

    @Test
    @DisplayName("Un producto se lee y se traduce a lo que Ventas necesita")
    void aProductIsReadAndTranslated() {
        UUID id = UUID.randomUUID();
        product(id, "cmp_1", "CAFE", "Café", "10");

        ProductInfo info = gateway().findProduct(CALLER, id).orElseThrow();

        assertThat(info).isEqualTo(new ProductInfo(id, "cmp_1", "CAFE", "Café", "PZA", "NONE", "ACTIVE"));
    }

    @Test
    @DisplayName("Un producto que inventario no conoce da vacío; sin permiso, rechazado; con un error del servidor, no disponible")
    void productLookupFailuresAreTranslated() {
        assertThat(gateway().findProduct(CALLER, UUID.randomUUID())).isEmpty();

        failProductLookup(403);
        assertThatThrownBy(() -> gateway().findProduct(CALLER, UUID.randomUUID())).isInstanceOf(InventoryRejectedException.class);

        failProductLookup(500);
        assertThatThrownBy(() -> gateway().findProduct(CALLER, UUID.randomUUID())).isInstanceOf(InventoryUnavailableException.class);
    }

    @Test
    @DisplayName("Apartar descuenta lo disponible y repetir la misma llave con el mismo cuerpo no descuenta otra vez")
    void reservingDiscountsAndARepeatedKeyDoesNot() {
        UUID product = UUID.randomUUID();
        product(product, "cmp_1", "CAFE", "Café", "1000");

        gateway().reserve(CALLER, reservation(product, "2", "S-2:1", "llave-estable"));
        // La cantidad llega con otra escala: el cuerpo es el mismo, así que es la misma operación.
        gateway().reserve(CALLER, reservation(product, "2.0000", "S-2:1", "llave-estable"));
        gateway().reserve(CALLER, reservation(product, "2.00", "S-2:1", "llave-estable"));
        gateway().reserve(CALLER, reservation(product, "100", "S-3:1", "llave-cien"));

        assertThat(available(product)).isEqualByComparingTo("898");
    }

    @Test
    @DisplayName("Reusar una llave con otro cuerpo se rechaza y no descuenta")
    void reusingAKeyWithAnotherBodyIsRejected() {
        UUID product = UUID.randomUUID();
        product(product, "cmp_1", "CAFE", "Café", "10");
        gateway().reserve(CALLER, reservation(product, "2", "S-10:1", "llave-10"));

        assertThatThrownBy(() -> gateway().reserve(CALLER, reservation(product, "3", "S-10:1", "llave-10")))
            .isInstanceOf(InventoryRejectedException.class);

        assertThat(available(product)).isEqualByComparingTo("8");
    }

    @Test
    @DisplayName("Si no alcanza el stock, Ventas lo traduce a falta de stock")
    void insufficientStockIsTranslated() {
        UUID product = UUID.randomUUID();
        product(product, "cmp_1", "CAFE", "Café", "1");

        assertThatThrownBy(() -> gateway().reserve(CALLER, reservation(product, "5", "S-4:1", "llave-4")))
            .isInstanceOf(InsufficientStockException.class);
    }

    @Test
    @DisplayName("Un 403, un 409, un 422 que no es de stock o un 404 se traducen a rechazado")
    void otherRejectionsAreTranslated() {
        UUID product = UUID.randomUUID();
        product(product, "cmp_1", "CAFE", "Café", "10");

        for (int status : new int[] {403, 409, 422, 404}) {
            failReservations(status);
            assertThatThrownBy(() -> gateway().reserve(CALLER, reservation(product, "1", "S-5:1", "llave-5-" + status)))
                .as("estado " + status)
                .isInstanceOf(InventoryRejectedException.class);
        }
    }

    @Test
    @DisplayName("Un error del servidor se traduce a no disponible")
    void serverErrorsAreUnavailable() {
        UUID product = UUID.randomUUID();
        product(product, "cmp_1", "CAFE", "Café", "10");

        failEverything(503);
        assertThatThrownBy(() -> gateway().reserve(CALLER, reservation(product, "1", "S-6:1", "llave-6a")))
            .isInstanceOf(InventoryUnavailableException.class);
        heal();

        failReservations(500);
        assertThatThrownBy(() -> gateway().reserve(CALLER, reservation(product, "1", "S-6:1", "llave-6b")))
            .isInstanceOf(InventoryUnavailableException.class);
    }

    @Test
    @DisplayName("Confirmar, devolver y liberar tienen su efecto en lo disponible, y repetir la llave no repite el efecto")
    void releaseCommitAndReturnHaveTheirEffect() {
        UUID product = UUID.randomUUID();
        product(product, "cmp_1", "CAFE", "Café", "10");
        gateway().reserve(CALLER, reservation(product, "3", "S-7:1", "llave-7-reserva"));

        gateway().commit(CALLER, reference("S-7:1", null, "llave-7-commit"));
        gateway().commit(CALLER, reference("S-7:1", null, "llave-7-commit"));
        assertThat(available(product)).isEqualByComparingTo("7");
        gateway().returnStock(CALLER, reference("S-7:1", "Venta cancelada", "llave-7-return"));
        assertThat(available(product)).isEqualByComparingTo("10");

        gateway().reserve(CALLER, reservation(product, "2", "S-8:1", "llave-8-reserva"));
        gateway().release(CALLER, reference("S-8:1", "Pago inválido", "llave-8-release"));
        assertThat(available(product)).isEqualByComparingTo("10");
    }

    @Test
    @DisplayName("Confirmar una referencia que inventario no tiene apartada se traduce a rechazado")
    void committingAnUnknownReferenceIsRejected() {
        assertThatThrownBy(() -> gateway().commit(CALLER, reference("NO-EXISTE:1", null, "llave-9")))
            .isInstanceOf(InventoryRejectedException.class)
            .hasMessageContaining("no active reservation");
    }

    static StockReservation reservation(UUID product, String quantity, String referenceId, String key) {
        return new StockReservation("cmp_1", "br_1", WAREHOUSE, product, new BigDecimal(quantity), "PZA", "SALE",
            referenceId, Instant.parse("2026-11-07T18:15:00Z"), key);
    }

    static StockReference reference(String referenceId, String reason, String key) {
        return new StockReference("cmp_1", "br_1", "SALE", referenceId, reason, key);
    }
}
