package com.jcode.jcomercy.resourcesecurity;

import org.springframework.security.core.Authentication;

import java.util.Collection;
import java.util.List;

/**
 * Lo que el token dice de quien llama: quién es, las empresas y sucursales que puede tocar y, si lo trae, la empresa en la
 * que entró ({@code ctx}). Sin {@code ctx} es un token de cuenta, el del inicio de sesión.
 */
public record JwtContext(String accountId, List<String> companyIds, List<String> branchIds, String companyContext) {

    public JwtContext(String accountId, List<String> companyIds, List<String> branchIds) {
        this(accountId, companyIds, branchIds, null);
    }

    public static JwtContext from(Authentication authentication) {
        if (authentication == null || !(authentication.getDetails() instanceof JwtContext context)) {
            return new JwtContext(null, List.of(), List.of(), null);
        }
        return context;
    }

    public boolean canAccessCompany(String companyId) {
        return companyId != null && companyIds.contains(companyId);
    }

    public boolean canAccessBranch(String branchId) {
        return branchId != null && branchIds.contains(branchId);
    }

    public static List<String> claimValues(Object claim) {
        if (!(claim instanceof Collection<?> values)) return List.of();
        return values.stream().filter(String.class::isInstance).map(String.class::cast)
                .filter(value -> !value.isBlank()).distinct().toList();
    }
}
