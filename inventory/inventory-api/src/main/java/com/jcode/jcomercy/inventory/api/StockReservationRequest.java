package com.jcode.jcomercy.inventory.api;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Apartar stock de un producto en un almacén para una referencia (por ejemplo una venta), hasta {@code expiresAt}. */
public record StockReservationRequest(String companyId, String branchId, UUID warehouseId, UUID productId,
                                      BigDecimal quantity, String unitCode, String referenceType, String referenceId,
                                      Instant expiresAt, String idempotencyKey) { }
