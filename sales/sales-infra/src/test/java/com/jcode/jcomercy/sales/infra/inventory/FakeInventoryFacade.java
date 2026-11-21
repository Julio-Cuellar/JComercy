package com.jcode.jcomercy.sales.infra.inventory;

import com.jcode.jcomercy.inventory.api.InventoryCaller;
import com.jcode.jcomercy.inventory.api.InventoryFacade;
import com.jcode.jcomercy.inventory.api.InventoryFacadeException;
import com.jcode.jcomercy.inventory.api.ProductSummary;
import com.jcode.jcomercy.inventory.api.StockReferenceRequest;
import com.jcode.jcomercy.inventory.api.StockReservationRequest;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Un inventario de mentira detrás de la API en proceso:
 * apartar descuenta, falta de stock y referencias desconocidas se rechazan, y una llave repetida con el mismo cuerpo no
 * repite el efecto mientras que con otro cuerpo se rechaza. Los fallos provocados usan los mismos números de estado que
 * el HTTP, para que las dos subclases de la batería se escriban igual.
 */
public final class FakeInventoryFacade implements InventoryFacade {

    public record Call(String method, InventoryCaller caller, String idempotencyKey, String referenceId, String reason) { }

    private final Map<UUID, ProductSummary> products = new HashMap<>();
    private final Map<UUID, BigDecimal> available = new HashMap<>();
    private final Map<String, String> bodiesByKey = new HashMap<>();
    private final Map<String, BigDecimal> reservedByReference = new HashMap<>();
    private final Map<String, UUID> productByReference = new HashMap<>();
    private final Map<String, BigDecimal> committedByReference = new HashMap<>();
    private final List<Call> calls = new CopyOnWriteArrayList<>();
    private int failEverything;
    private int failProductLookup;
    private int failReservations;
    private int failCommit;
    private int failReturns;

    public List<Call> calls() {
        return List.copyOf(calls);
    }

    public synchronized void clearCalls() {
        calls.clear();
    }

    public synchronized void reset() {
        products.clear();
        available.clear();
        bodiesByKey.clear();
        reservedByReference.clear();
        productByReference.clear();
        committedByReference.clear();
        calls.clear();
        heal();
    }

    public synchronized void product(UUID id, String companyId, String sku, String name, String stock) {
        products.put(id, new ProductSummary(id, companyId, sku, name, "PZA", "NONE", "ACTIVE"));
        available.put(id, new BigDecimal(stock));
    }

    public synchronized BigDecimal available(UUID id) {
        return available.get(id);
    }

    public synchronized void failProductLookup(int status) {
        this.failProductLookup = status;
    }

    public synchronized void failReservations(int status) {
        this.failReservations = status;
    }

    public synchronized void failEverything(int status) {
        this.failEverything = status;
    }

    public synchronized void failCommit(int status) {
        this.failCommit = status;
    }

    public synchronized void failReturns(int status) {
        this.failReturns = status;
    }

    public synchronized void heal() {
        failEverything = 0;
        failProductLookup = 0;
        failReservations = 0;
        failCommit = 0;
        failReturns = 0;
    }

    @Override
    public synchronized Optional<ProductSummary> findProduct(InventoryCaller caller, UUID productId) {
        calls.add(new Call("findProduct", caller, null, null, null));
        fail(failEverything);
        fail(failProductLookup);
        return Optional.ofNullable(products.get(productId));
    }

    @Override
    public synchronized void reserve(InventoryCaller caller, StockReservationRequest request) {
        calls.add(new Call("reserve", caller, request.idempotencyKey(), request.referenceId(), null));
        fail(failEverything);
        fail(failReservations);
        String body = request.productId() + "|" + request.quantity().stripTrailingZeros().toPlainString() + "|"
            + request.referenceId();
        if (replay(caller, request.idempotencyKey(), body)) {
            return;
        }
        BigDecimal free = available.getOrDefault(request.productId(), BigDecimal.ZERO);
        if (free.compareTo(request.quantity()) < 0) {
            throw new InventoryFacadeException(InventoryFacadeException.Kind.INSUFFICIENT_STOCK,
                "insufficient available stock for reservation");
        }
        String reference = request.referenceId().toUpperCase();
        available.put(request.productId(), free.subtract(request.quantity()));
        reservedByReference.put(reference, request.quantity());
        productByReference.put(reference, request.productId());
    }

    @Override
    public synchronized void release(InventoryCaller caller, StockReferenceRequest request) {
        calls.add(new Call("release", caller, request.idempotencyKey(), request.referenceId(), request.reason()));
        fail(failEverything);
        if (replay(caller, request.idempotencyKey(), "release|" + request.referenceId() + "|" + request.reason())) {
            return;
        }
        String reference = request.referenceId().toUpperCase();
        BigDecimal quantity = reservedByReference.remove(reference);
        if (quantity == null) {
            throw noReservation();
        }
        available.merge(productByReference.get(reference), quantity, BigDecimal::add);
    }

    @Override
    public synchronized void commit(InventoryCaller caller, StockReferenceRequest request) {
        calls.add(new Call("commit", caller, request.idempotencyKey(), request.referenceId(), request.reason()));
        fail(failEverything);
        fail(failCommit);
        if (replay(caller, request.idempotencyKey(), "commit|" + request.referenceId() + "|" + request.reason())) {
            return;
        }
        String reference = request.referenceId().toUpperCase();
        BigDecimal quantity = reservedByReference.remove(reference);
        if (quantity == null) {
            throw noReservation();
        }
        committedByReference.put(reference, quantity);
    }

    @Override
    public synchronized void returnStock(InventoryCaller caller, StockReferenceRequest request) {
        calls.add(new Call("returnStock", caller, request.idempotencyKey(), request.referenceId(), request.reason()));
        fail(failEverything);
        fail(failReturns);
        if (replay(caller, request.idempotencyKey(), "return|" + request.referenceId() + "|" + request.reason())) {
            return;
        }
        String reference = request.referenceId().toUpperCase();
        BigDecimal quantity = committedByReference.remove(reference);
        if (quantity == null) {
            throw new InventoryFacadeException(InventoryFacadeException.Kind.NOT_FOUND,
                "no stock issue found for this reference");
        }
        available.merge(productByReference.get(reference), quantity, BigDecimal::add);
    }

    /** Verdadero si es una repetición exacta; falla si la llave ya se usó con otro cuerpo. */
    private boolean replay(InventoryCaller caller, String key, String body) {
        String scope = caller.authorization() + "|" + key;
        String previous = bodiesByKey.putIfAbsent(scope, body);
        if (previous == null) {
            return false;
        }
        if (!previous.equals(body)) {
            throw new InventoryFacadeException(InventoryFacadeException.Kind.REJECTED,
                "Idempotency key reused with different request payload");
        }
        return true;
    }

    private static InventoryFacadeException noReservation() {
        return new InventoryFacadeException(InventoryFacadeException.Kind.NOT_FOUND,
            "no active reservation found for this reference");
    }

    private static void fail(int status) {
        switch (status) {
            case 0 -> { }
            case 403 -> throw new InventoryFacadeException(InventoryFacadeException.Kind.FORBIDDEN, "forbidden");
            case 404 -> throw new InventoryFacadeException(InventoryFacadeException.Kind.NOT_FOUND, "not found");
            case 409, 422 -> throw new InventoryFacadeException(InventoryFacadeException.Kind.REJECTED, "rejected " + status);
            default -> throw new IllegalStateException("Error interno del servidor " + status);
        }
    }
}
