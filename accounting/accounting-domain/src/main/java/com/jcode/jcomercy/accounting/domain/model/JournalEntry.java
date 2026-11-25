package com.jcode.jcomercy.accounting.domain.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record JournalEntry(String companyId, String description, LocalDate date, String currency,
                           List<JournalLine> lines, BigDecimal totalDebits, BigDecimal totalCredits) {
    public JournalEntry {
        if (companyId == null || companyId.isBlank()) throw new IllegalArgumentException("company is required");
        if (description == null || description.isBlank()) throw new IllegalArgumentException("description is required");
        if (date == null) throw new IllegalArgumentException("date is required");
        if (currency == null || !currency.matches("[A-Z]{3}")) throw new IllegalArgumentException("currency must be an ISO 4217 code");
        lines = List.copyOf(lines);
        if (lines.size() < 2) throw new IllegalArgumentException("an entry needs at least two lines");
        totalDebits = lines.stream().map(JournalLine::debit).reduce(BigDecimal.ZERO, BigDecimal::add);
        totalCredits = lines.stream().map(JournalLine::credit).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (totalDebits.signum() <= 0 || totalDebits.compareTo(totalCredits) != 0)
            throw new IllegalArgumentException("el debe y haber deben estar equilibrados");
    }

    public static JournalEntry post(String companyId, String description, LocalDate date, String currency,
                                    List<JournalLine> lines) {
        return new JournalEntry(companyId, description.trim(), date, currency.trim().toUpperCase(),
                lines, BigDecimal.ZERO, BigDecimal.ZERO);
    }
}
