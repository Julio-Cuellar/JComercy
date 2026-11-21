package com.jcode.jcomercy.inventory.api;

import java.util.UUID;

/** Lo que otros módulos necesitan saber de un producto de inventario. */
public record ProductSummary(UUID id, String companyId, String sku, String name, String stockUnitCode,
                             String trackingMode, String status) { }
