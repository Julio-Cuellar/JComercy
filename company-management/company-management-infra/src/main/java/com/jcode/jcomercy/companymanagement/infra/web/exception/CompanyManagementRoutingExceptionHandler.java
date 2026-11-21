package com.jcode.jcomercy.companymanagement.infra.web.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * Las rutas que no existen y los métodos no permitidos no tienen controlador, así que el manejador acotado de company-management
 * no los alcanza (F4.2). Este es el único de company-management que no se acota: responde esos dos errores con la forma de siempre.
 * En una sola aplicación hay uno por módulo y gana el de menor número de orden.
 */
@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE + 1)
public class CompanyManagementRoutingExceptionHandler {
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ProblemDetails> handleUnknownRoute(NoResourceFoundException ex, HttpServletRequest request) {
        ProblemDetails problem = ProblemDetails.of(
            "https://jcomercy.com/errors/route-not-found",
            "Dirección No Encontrada",
            HttpStatus.NOT_FOUND.value(),
            "La dirección solicitada no existe. Revisa que esté bien escrita.",
            request.getRequestURI(),
            "NOT_FOUND"
        );
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problem);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ProblemDetails> handleUnsupportedMethod(HttpRequestMethodNotSupportedException ex,
                                                                  HttpServletRequest request) {
        ProblemDetails problem = ProblemDetails.of(
            "https://jcomercy.com/errors/method-not-allowed",
            "Método No Permitido",
            HttpStatus.METHOD_NOT_ALLOWED.value(),
            "Esa dirección no admite este método. Revisa la documentación del contrato.",
            request.getRequestURI(),
            "METHOD_NOT_ALLOWED"
        );
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).headers(ex.getHeaders()).body(problem);
    }
}
