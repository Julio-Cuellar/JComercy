package com.jcode.jcomercy.sales.infra.inventory;

import com.jcode.jcomercy.inventory.api.InventoryCaller;
import com.jcode.jcomercy.inventory.api.InventoryFacade;
import com.jcode.jcomercy.inventory.api.InventoryFacadeException;
import com.jcode.jcomercy.inventory.api.StockReferenceRequest;
import com.jcode.jcomercy.inventory.api.StockReservationRequest;
import com.jcode.jcomercy.sales.application.exception.InsufficientStockException;
import com.jcode.jcomercy.sales.application.exception.InventoryRejectedException;
import com.jcode.jcomercy.sales.application.exception.InventoryUnavailableException;
import com.jcode.jcomercy.sales.application.port.InventoryGatewayPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;

/**
 * Habla con inventario dentro del mismo proceso, por su API ({@link InventoryFacade}), y traduce igual que
 * {@code HttpInventoryGateway}: falta de stock es {@code InsufficientStockException}; una respuesta de negocio de
 * inventario (sin permiso, no existe, regla incumplida, llave reusada con otro cuerpo) es {@code InventoryRejectedException};
 * cualquier otra falla es «no disponible», que se puede reintentar con la misma llave.
 */
public class InProcessInventoryGateway implements InventoryGatewayPort {
    private static final Logger log = LoggerFactory.getLogger(InProcessInventoryGateway.class);

    private final InventoryFacade inventory;

    public InProcessInventoryGateway(InventoryFacade inventory) {
        this.inventory = inventory;
    }

    @Override
    public Optional<ProductInfo> findProduct(Caller caller, UUID productId) {
        return translate(() -> inventory.findProduct(caller(caller), productId)
            .map(p -> new ProductInfo(p.id(), p.companyId(), p.sku(), p.name(), p.stockUnitCode(), p.trackingMode(),
                p.status())));
    }

    @Override
    public void reserve(Caller caller, StockReservation request) {
        translate(() -> {
            inventory.reserve(caller(caller), new StockReservationRequest(request.companyId(), request.branchId(),
                request.warehouseId(), request.productId(), request.quantity(), request.unitCode(),
                request.referenceType(), request.referenceId(), request.expiresAt(), request.idempotencyKey()));
            return null;
        });
    }

    @Override
    public void release(Caller caller, StockReference reference) {
        translate(() -> {
            inventory.release(caller(caller), reference(reference));
            return null;
        });
    }

    @Override
    public void commit(Caller caller, StockReference reference) {
        translate(() -> {
            inventory.commit(caller(caller), reference(reference));
            return null;
        });
    }

    @Override
    public void returnStock(Caller caller, StockReference reference) {
        translate(() -> {
            inventory.returnStock(caller(caller), reference(reference));
            return null;
        });
    }

    private static InventoryCaller caller(Caller caller) {
        return new InventoryCaller(caller.authorization(), caller.correlationId());
    }

    private static StockReferenceRequest reference(StockReference reference) {
        return new StockReferenceRequest(reference.companyId(), reference.branchId(), reference.referenceType(),
            reference.referenceId(), reference.reason(), reference.idempotencyKey());
    }

    private static <T> T translate(Supplier<T> call) {
        try {
            return call.get();
        } catch (InventoryFacadeException e) {
            log.warn("Inventario respondió {} mensaje={}", e.kind(), e.getMessage());
            if (e.kind() == InventoryFacadeException.Kind.INSUFFICIENT_STOCK) {
                throw new InsufficientStockException(e.getMessage());
            }
            throw new InventoryRejectedException(e.getMessage());
        } catch (InventoryRejectedException | InsufficientStockException | InventoryUnavailableException e) {
            throw e;
        } catch (RuntimeException e) {
            log.warn("Inventario falló dentro del proceso: {}", e.toString());
            throw new InventoryUnavailableException("Inventario no pudo atender la solicitud", e);
        }
    }
}
