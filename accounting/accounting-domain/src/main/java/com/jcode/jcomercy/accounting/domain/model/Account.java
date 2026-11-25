package com.jcode.jcomercy.accounting.domain.model;

public record Account(String companyId, String code, String name, AccountType type, boolean active) {
    public Account {
        if (companyId == null || companyId.isBlank()) throw new IllegalArgumentException("company is required");
        if (code == null || !code.matches("[0-9A-Za-z.-]{2,20}")) throw new IllegalArgumentException("account code must contain 2 to 20 letters or numbers");
        if (name == null || name.isBlank()) throw new IllegalArgumentException("account name is required");
        if (type == null) throw new IllegalArgumentException("account type is required");
        code = code.trim().toUpperCase(); name = name.trim();
    }
}
