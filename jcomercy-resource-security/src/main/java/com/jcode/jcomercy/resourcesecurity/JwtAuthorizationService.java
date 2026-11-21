package com.jcode.jcomercy.resourcesecurity;

import com.jcode.jcomercy.core.authorization.Permissions;
import org.springframework.security.core.Authentication;

/**
 * Decide con el token de empresa y nada más: sus empresas, sus sucursales y sus permisos. Que la persona siga
 * perteneciendo a la empresa lo comprueba company-management al emitir el token (ver el modelo de autorización).
 * <p>
 * No es un bean: cada aplicación declara el suyo. Ventas usa esta clase tal cual; inventario la amplía con el acceso
 * por almacén y con los permisos heredados.
 */
public class JwtAuthorizationService {
    private static final String PERMISSION_PREFIX = "PERM_";

    public boolean canAccessCompany(Authentication authentication, String companyId) {
        return JwtContext.from(authentication).canAccessCompany(companyId);
    }

    public boolean canAccessBranch(Authentication authentication, String branchId) {
        return JwtContext.from(authentication).canAccessBranch(branchId);
    }

    public boolean hasPermission(Authentication authentication, String permission) {
        if (authentication == null || permission == null) return false;
        return authentication.getAuthorities().stream()
                .map(authority -> authority.getAuthority())
                .filter(authority -> authority.startsWith(PERMISSION_PREFIX))
                .map(authority -> authority.substring(PERMISSION_PREFIX.length()))
                .anyMatch(granted -> Permissions.matches(granted, permission));
    }
}
