package com.jcode.jcomercy.companymanagement.infra.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Control de acceso de las rutas REST de cuentas y empresas, en dos pasos y en este orden: primero a quién pertenece
 * lo que se pide ({@link RestOwnershipInterceptor}) y luego qué permite el rol de quien lo pide
 * ({@link RestPermissionInterceptor}).
 *
 * <p>Solo revisan a los controladores de company-management. Se acotan por controlador y no por ruta porque en una sola
 * aplicación inventario y ventas comparten el prefijo {@code /api/v1/companies/{...}/**}.
 */
@Configuration
public class RestAccessConfig implements WebMvcConfigurer {

    private static final String[] PROTECTED_PATHS = {
        "/api/v1/accounts/{publicAccountId}/**", "/api/v1/companies/{publicCompanyId}/**"
    };
    // El registro es público: todavía no existe la cuenta a la que pertenecer.
    private static final String PUBLIC_PATH = "/api/v1/accounts/registration";
    private static final String OWN_PACKAGE = "com.jcode.jcomercy.companymanagement.";

    private final RestOwnershipInterceptor ownership;
    private final RestPermissionInterceptor permissions;

    public RestAccessConfig(RestOwnershipInterceptor ownership, RestPermissionInterceptor permissions) {
        this.ownership = ownership;
        this.permissions = permissions;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(onlyOwnControllers(ownership)).addPathPatterns(PROTECTED_PATHS).excludePathPatterns(PUBLIC_PATH);
        registry.addInterceptor(onlyOwnControllers(permissions)).addPathPatterns(PROTECTED_PATHS).excludePathPatterns(PUBLIC_PATH);
    }

    /** Deja pasar todo lo que no atiende un controlador de company-management. */
    private static HandlerInterceptor onlyOwnControllers(HandlerInterceptor inner) {
        return new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
                throws Exception {
                return !isOwn(handler) || inner.preHandle(request, response, handler);
            }
        };
    }

    private static boolean isOwn(Object handler) {
        return handler instanceof HandlerMethod method && method.getBeanType().getName().startsWith(OWN_PACKAGE);
    }
}
