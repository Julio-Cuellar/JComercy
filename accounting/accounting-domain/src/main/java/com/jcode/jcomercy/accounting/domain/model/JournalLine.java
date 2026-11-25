package com.jcode.jcomercy.accounting.domain.model;

import java.math.BigDecimal;
import java.util.Objects;

public record JournalLine(String accountCode, String branchId, BigDecimal debit, BigDecimal credit) {
    public JournalLine {
        if (accountCode == null || accountCode.isBlank()) throw new IllegalArgumentException("account code is required");
        Objects.requireNonNull(debit, "debit is required");
        Objects.requireNonNull(credit, "credit is required");
        if (debit.signum() < 0 || credit.signum() < 0) throw new IllegalArgumentException("amounts cannot be negative");
        if ((debit.signum() > 0) == (credit.signum() > 0))
            throw new IllegalArgumentException("a line must have either debe or haber");
    }
}
