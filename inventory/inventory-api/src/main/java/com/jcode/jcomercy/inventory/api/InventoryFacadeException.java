package com.jcode.jcomercy.inventory.api;

/** Una respuesta de negocio de inventario, no una falla suya. {@link #kind()} dice de qué tipo. */
public class InventoryFacadeException extends RuntimeException {

    public enum Kind {
        /** Quien llama no tiene permiso o no pertenece a esa empresa o sucursal. */
        FORBIDDEN,
        /** No existe lo que se pidió (una reserva, una salida, un producto). */
        NOT_FOUND,
        /** Inventario dijo que no: regla de negocio incumplida, llave reusada con otro cuerpo... */
        REJECTED,
        /** No alcanza el stock disponible. */
        INSUFFICIENT_STOCK
    }

    private final Kind kind;

    public InventoryFacadeException(Kind kind, String message) {
        super(message);
        this.kind = kind;
    }

    public Kind kind() {
        return kind;
    }
}
