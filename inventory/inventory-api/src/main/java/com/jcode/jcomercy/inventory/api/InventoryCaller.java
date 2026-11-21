package com.jcode.jcomercy.inventory.api;

/**
 * Quién llama: el encabezado {@code Authorization} de su petición (con su token, {@code Bearer ...}), que inventario
 * vuelve a leer para decidir con sus propios permisos, y el identificador de seguimiento.
 */
public record InventoryCaller(String authorization, String correlationId) { }
