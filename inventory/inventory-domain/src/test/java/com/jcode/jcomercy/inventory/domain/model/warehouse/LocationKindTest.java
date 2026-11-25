package com.jcode.jcomercy.inventory.domain.model.warehouse;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class LocationKindTest {

    @Test
    @DisplayName("Solo los espacios terminales pueden guardar existencias")
    void onlyTerminalStorageLocationsAcceptStock() {
        assertThat(LocationKind.SECTION.acceptsStock()).isFalse();
        assertThat(LocationKind.AISLE.acceptsStock()).isFalse();
        assertThat(LocationKind.RACK.acceptsStock()).isFalse();
        assertThat(LocationKind.SHELF.acceptsStock()).isFalse();
        assertThat(LocationKind.BIN.acceptsStock()).isTrue();
        assertThat(LocationKind.STORAGE.acceptsStock()).isTrue();
    }

    @Test
    @DisplayName("Las secciones, pasillos, anaqueles y estantes pueden contener niveles")
    void structuralLocationsCanContainChildren() {
        assertThat(LocationKind.SECTION.canContainChildren()).isTrue();
        assertThat(LocationKind.AISLE.canContainChildren()).isTrue();
        assertThat(LocationKind.RACK.canContainChildren()).isTrue();
        assertThat(LocationKind.SHELF.canContainChildren()).isTrue();
        assertThat(LocationKind.BIN.canContainChildren()).isFalse();
        assertThat(LocationKind.STORAGE.canContainChildren()).isFalse();
    }
}
