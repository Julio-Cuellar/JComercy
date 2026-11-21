package com.jcode.jcomercy.inventory.infra.web.exception;

import java.util.Map;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Las rutas que no existen y los métodos no permitidos no tienen controlador, así que el manejador acotado de inventario
 * no los alcanza (F4.2). Este es el único de inventario que no se acota: responde esos dos errores con la forma de siempre.
 * En una sola aplicación hay uno por módulo y gana el de menor número de orden.
 */
@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE + 2)
public class InventoryRoutingExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(InventoryRoutingExceptionHandler.class);

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Map<String, String>> handleUnknownRoute(NoResourceFoundException exception) {
        log.warn("Ruta de inventario inexistente: {}", exception.getResourcePath());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("code", "NOT_FOUND",
                "message", "La dirección solicitada no existe. Revisa que esté bien escrita."));
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<Map<String, String>> handleUnsupportedMethod(HttpRequestMethodNotSupportedException exception) {
        log.warn("Método no permitido en inventario: {}", exception.getMethod());
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).headers(exception.getHeaders())
                .body(Map.of("code", "METHOD_NOT_ALLOWED",
                        "message", "Esa dirección no admite este método. Revisa la documentación del contrato."));
    }
}
