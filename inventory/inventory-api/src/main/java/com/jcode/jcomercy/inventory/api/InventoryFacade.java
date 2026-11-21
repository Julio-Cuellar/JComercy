package com.jcode.jcomercy.inventory.api;

import java.util.Optional;
import java.util.UUID;

/**
 * Lo que otros módulos le piden a Inventario dentro del mismo proceso: consultar un producto y apartar, liberar,
 * confirmar o devolver stock. Hace lo mismo que las rutas REST equivalentes: revisa los permisos de quien llama con su
 * token, reconoce una operación repetida por su llave de idempotencia y su cuerpo, y deja el mismo resultado.
 *
 * <p>Las fallas de negocio se lanzan como {@link InventoryFacadeException}; cualquier otra excepción es una falla del
 * propio inventario (el equivalente de un 5xx) y quien llama puede reintentar con la misma llave.
 */
public interface InventoryFacade {

    /** El producto, o vacío si inventario no lo conoce. Sin permiso de lectura lanza {@code FORBIDDEN}. */
    Optional<ProductSummary> findProduct(InventoryCaller caller, UUID productId);

    /** Aparta stock para una referencia. Si no alcanza, lanza {@code INSUFFICIENT_STOCK}. */
    void reserve(InventoryCaller caller, StockReservationRequest request);

    /** Libera lo apartado para una referencia. */
    void release(InventoryCaller caller, StockReferenceRequest request);

    /** Confirma lo apartado para una referencia: el stock sale de verdad. */
    void commit(InventoryCaller caller, StockReferenceRequest request);

    /** Devuelve al saldo lo que salió con una referencia, por ejemplo una venta cancelada. */
    void returnStock(InventoryCaller caller, StockReferenceRequest request);
}
