package com.jcode.jcomercy.accounting.domain.model;

import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JournalEntryTest {
    @Test
    void acceptsBalancedEntryWithBranchDimension() {
        var entry = JournalEntry.post("company-1", "Compra de insumos", LocalDate.of(2026, 11, 25), "MXN", List.of(
            new JournalLine("1100", "branch-1", new BigDecimal("250.00"), BigDecimal.ZERO),
            new JournalLine("2100", "branch-1", BigDecimal.ZERO, new BigDecimal("250.00"))));
        assertThat(entry.lines()).hasSize(2);
        assertThat(entry.totalDebits()).isEqualByComparingTo("250.00");
    }

    @Test
    void rejectsUnbalancedEntries() {
        assertThatThrownBy(() -> JournalEntry.post("company-1", "Descuadre", LocalDate.now(), "MXN", List.of(
            new JournalLine("1100", null, new BigDecimal("250.00"), BigDecimal.ZERO),
            new JournalLine("2100", null, BigDecimal.ZERO, new BigDecimal("249.00")))))
            .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("debe y haber");
    }

    @Test
    void rejectsLinesWithBothDebitAndCreditOrNegativeAmount() {
        assertThatThrownBy(() -> new JournalLine("1100", null, BigDecimal.ONE, BigDecimal.ONE))
            .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new JournalLine("1100", null, new BigDecimal("-1"), BigDecimal.ZERO))
            .isInstanceOf(IllegalArgumentException.class);
    }
}
