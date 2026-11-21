package com.jcode.jcomercy.resourcesecurity;

import java.util.List;

/**
 * Las rutas de un módulo que se atienden sin sesión (iniciar sesión, el contrato, la salud). Cada módulo registra un bean
 * con las suyas y la cadena de seguridad única las junta todas; todo lo demás pide un token válido.
 */
@FunctionalInterface
public interface PublicRoutes {

    /** Patrones de ruta de Ant, por ejemplo {@code /api/v1/auth/login} o {@code /swagger-ui/**}. */
    List<String> patterns();
}
