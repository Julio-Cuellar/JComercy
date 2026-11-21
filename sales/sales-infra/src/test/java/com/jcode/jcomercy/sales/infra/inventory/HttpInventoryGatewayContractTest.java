package com.jcode.jcomercy.sales.infra.inventory;

import com.jcode.jcomercy.sales.application.port.InventoryGatewayPort;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.Duration;
import java.util.UUID;

/** La batería de Ventas ↔ Inventario contra el adaptador HTTP, con el inventario falso por HTTP. */
class HttpInventoryGatewayContractTest extends InventoryGatewayContract {

    private static FakeInventoryServer inventory;
    private HttpInventoryGateway gateway;

    @BeforeAll
    static void startInventory() throws IOException {
        inventory = FakeInventoryServer.start();
    }

    @AfterAll
    static void stopInventory() {
        inventory.close();
    }

    @BeforeEach
    void freshGateway() {
        heal();
        inventory.delay(0);
        inventory.requests.clear();
        gateway = new HttpInventoryGateway(inventory.baseUrl(), Duration.ofSeconds(2), Duration.ofSeconds(2));
    }

    @Override
    protected InventoryGatewayPort gateway() {
        return gateway;
    }

    @Override
    protected void product(UUID id, String companyId, String sku, String name, String stock) {
        inventory.product(id, companyId, sku, name, stock);
    }

    @Override
    protected BigDecimal available(UUID id) {
        return inventory.available(id);
    }

    @Override
    protected void failProductLookup(int status) {
        inventory.failPath("/api/v1/products/", status);
    }

    @Override
    protected void failReservations(int status) {
        inventory.failPath("/stock/reservations", status);
    }

    @Override
    protected void failEverything(int status) {
        inventory.failAllWith(status);
    }

    @Override
    protected void heal() {
        inventory.failAllWith(0);
        inventory.healPaths();
    }
}
