package com.jcode.jcomercy.inventory.api;

/** Una operación sobre todo lo apartado o entregado con una referencia: liberar, confirmar o devolver. */
public record StockReferenceRequest(String companyId, String branchId, String referenceType, String referenceId,
                                    String reason, String idempotencyKey) { }
