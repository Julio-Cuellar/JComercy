package com.jcode.jcomercy.accounting.domain.model;

import java.time.LocalDate;

public record AccountingPeriod(String companyId, String name, LocalDate startDate, LocalDate endDate, boolean closed) {
    public AccountingPeriod {
        if (companyId == null || companyId.isBlank()) throw new IllegalArgumentException("company is required");
        if (name == null || name.isBlank()) throw new IllegalArgumentException("period name is required");
        if (startDate == null || endDate == null || endDate.isBefore(startDate))
            throw new IllegalArgumentException("la fecha final no puede ser anterior a la fecha inicial");
    }

    public boolean contains(LocalDate date) { return !closed && !date.isBefore(startDate) && !date.isAfter(endDate); }
}
