package com.jcode.jcomercy.inventory.domain.model.warehouse;

/** Tipo funcional de un nodo de organización física del almacén. */
public enum LocationKind {
    SECTION(true, false),
    AISLE(true, false),
    RACK(true, false),
    SHELF(true, false),
    BIN(false, true),
    STORAGE(false, true);

    private final boolean canContainChildren;
    private final boolean acceptsStock;

    LocationKind(boolean canContainChildren, boolean acceptsStock) {
        this.canContainChildren = canContainChildren;
        this.acceptsStock = acceptsStock;
    }

    public boolean canContainChildren() { return canContainChildren; }
    public boolean acceptsStock() { return acceptsStock; }
}
