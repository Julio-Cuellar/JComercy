package com.jcode.jcomercy.sales.infra.inventory;

import com.jcode.jcomercy.sales.application.port.InventoryGatewayPort;
import org.junit.jupiter.api.BeforeEach;

import java.math.BigDecimal;
import java.util.UUID;

/** La misma batería de Ventas ↔ Inventario contra el adaptador en proceso, con un inventario de mentira detrás de la API. */
class InProcessInventoryGatewayContractTest extends InventoryGatewayContract {

    private FakeInventoryFacade inventory;
    private InProcessInventoryGateway gateway;

    @BeforeEach
    void freshGateway() {
        inventory = new FakeInventoryFacade();
        gateway = new InProcessInventoryGateway(inventory);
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
        inventory.failProductLookup(status);
    }

    @Override
    protected void failReservations(int status) {
        inventory.failReservations(status);
    }

    @Override
    protected void failEverything(int status) {
        inventory.failEverything(status);
    }

    @Override
    protected void heal() {
        inventory.heal();
    }
}
