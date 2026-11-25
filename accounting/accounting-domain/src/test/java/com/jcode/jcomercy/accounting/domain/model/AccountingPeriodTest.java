package com.jcode.jcomercy.accounting.domain.model;

import org.junit.jupiter.api.Test;
import java.time.LocalDate;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AccountingPeriodTest {
    @Test void periodCannotEndBeforeItStarts() {
        assertThatThrownBy(() -> new AccountingPeriod("company-1", "Noviembre", LocalDate.of(2026, 11, 30), LocalDate.of(2026, 11, 1), false))
            .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("fecha final");
    }
}
