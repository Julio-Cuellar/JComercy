package com.jcode.jcomercy.inventory.infra.api;

import com.fasterxml.jackson.core.JsonGenerator;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jcode.jcomercy.inventory.api.InventoryCaller;
import com.jcode.jcomercy.inventory.api.InventoryFacade;
import com.jcode.jcomercy.inventory.api.InventoryFacadeException;
import com.jcode.jcomercy.inventory.api.InventoryFacadeException.Kind;
import com.jcode.jcomercy.inventory.api.ProductSummary;
import com.jcode.jcomercy.inventory.api.StockReferenceRequest;
import com.jcode.jcomercy.inventory.api.StockReservationRequest;
import com.jcode.jcomercy.inventory.application.exception.InventoryApplicationException;
import com.jcode.jcomercy.inventory.application.service.ProductApplicationService;
import com.jcode.jcomercy.inventory.application.service.ReservationApplicationService;
import com.jcode.jcomercy.inventory.application.service.StockApplicationService;
import com.jcode.jcomercy.inventory.domain.exception.InventoryDomainException;
import com.jcode.jcomercy.inventory.infra.idempotency.InventoryIdempotencyService;
import com.jcode.jcomercy.inventory.infra.security.JwtAuthorizationService;
import com.jcode.jcomercy.resourcesecurity.JwtTokenService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Consumer;

/**
 * La API de inventario para otros módulos, dentro del mismo proceso. Hace lo mismo que las rutas REST de reservas,
 * devoluciones y productos: lee el token de quien llama y revisa los mismos permisos que los controladores, reconoce una
 * operación repetida por su llave y por su cuerpo (con la misma tabla de llaves que el filtro HTTP, y el mismo cuerpo que
 * escribe Ventas por la red, así que las dos vías se reconocen entre sí) y recuerda también las respuestas de negocio.
 * Una falla inesperada no se recuerda: se puede reintentar con la misma llave.
 */
@Component
public class InventoryFacadeAdapter implements InventoryFacade {
    private static final Logger log = LoggerFactory.getLogger(InventoryFacadeAdapter.class);
    private static final String INSUFFICIENT_STOCK = "insufficient available stock";

    private final JwtTokenService tokens;
    private final JwtAuthorizationService authorization;
    private final ProductApplicationService products;
    private final ReservationApplicationService reservations;
    private final StockApplicationService stock;
    private final InventoryIdempotencyService idempotency;
    private final ObjectMapper mapper = new ObjectMapper().enable(JsonGenerator.Feature.WRITE_BIGDECIMAL_AS_PLAIN);

    public InventoryFacadeAdapter(JwtTokenService tokens, JwtAuthorizationService authorization,
                                  ProductApplicationService products, ReservationApplicationService reservations,
                                  StockApplicationService stock, InventoryIdempotencyService idempotency) {
        this.tokens = tokens;
        this.authorization = authorization;
        this.products = products;
        this.reservations = reservations;
        this.stock = stock;
        this.idempotency = idempotency;
    }

    @Override
    public Optional<ProductSummary> findProduct(InventoryCaller caller, UUID productId) {
        Authentication authentication = authenticate(caller);
        try {
            var product = products.get(productId);
            if (!authorization.canAccessCompany(authentication, product.companyId())
                    || !authorization.hasAnyPermission(authentication, "inventory.products.read", "inventory.products.manage")) {
                throw new InventoryFacadeException(Kind.FORBIDDEN, "Sin permiso para consultar este producto");
            }
            return Optional.of(new ProductSummary(product.id(), product.companyId(), product.sku(), product.name(),
                    product.stockUnitCode(), product.trackingMode().name(), product.status().name()));
        } catch (InventoryApplicationException e) {
            if (e.kind() == InventoryApplicationException.Kind.NOT_FOUND) {
                return Optional.empty();
            }
            throw facadeException(e);
        }
    }

    @Override
    public void reserve(InventoryCaller caller, StockReservationRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("warehouseId", request.warehouseId());
        body.put("productId", request.productId());
        body.put("quantity", request.quantity().stripTrailingZeros());
        body.put("unitCode", request.unitCode());
        body.put("referenceType", request.referenceType());
        body.put("referenceId", request.referenceId());
        body.put("expiresAt", request.expiresAt().toString());
        run(caller, request.companyId(), request.idempotencyKey(), body, authentication -> {
            requireWrite(authentication, request.companyId(), request.branchId());
            reservations.reserve(new ReservationApplicationService.ReserveCommand(request.companyId(), request.branchId(),
                    request.warehouseId(), null, request.productId(), request.quantity(), request.unitCode(),
                    request.referenceType(), request.referenceId(), request.expiresAt(), authentication.getName(),
                    correlation(caller)));
        });
    }

    @Override
    public void release(InventoryCaller caller, StockReferenceRequest request) {
        run(caller, request.companyId(), request.idempotencyKey(), referenceBody(request), authentication -> {
            requireWrite(authentication, request.companyId(), request.branchId());
            reservations.release(referenceCommand(request, authentication, caller));
        });
    }

    @Override
    public void commit(InventoryCaller caller, StockReferenceRequest request) {
        run(caller, request.companyId(), request.idempotencyKey(), referenceBody(request), authentication -> {
            requireWrite(authentication, request.companyId(), request.branchId());
            reservations.commit(referenceCommand(request, authentication, caller));
        });
    }

    @Override
    public void returnStock(InventoryCaller caller, StockReferenceRequest request) {
        run(caller, request.companyId(), request.idempotencyKey(), referenceBody(request), authentication -> {
            // Devolver sube la existencia: no basta el permiso angosto de reservas.
            if (!authorization.canAccessCompany(authentication, request.companyId())
                    || !authorization.canAccessBranch(authentication, request.branchId())
                    || !authorization.hasPermission(authentication, "inventory.stock.write")) {
                throw new InventoryFacadeException(Kind.FORBIDDEN, "Sin permiso para devolver stock");
            }
            stock.returnByReference(new StockApplicationService.ReturnCommand(request.companyId(), request.branchId(),
                    request.referenceType(), request.referenceId(), request.reason(), authentication.getName(),
                    correlation(caller)));
        });
    }

    // ---- Permisos, cuerpos y llaves ----

    /** Apartar, liberar y confirmar también las hace quien vende: basta {@code inventory.reservations.write}. */
    private void requireWrite(Authentication authentication, String companyId, String branchId) {
        if (!authorization.canAccessCompany(authentication, companyId)
                || !authorization.canAccessBranch(authentication, branchId)
                || !authorization.hasAnyPermission(authentication, "inventory.stock.write", "inventory.reservations.write")) {
            throw new InventoryFacadeException(Kind.FORBIDDEN, "Sin permiso para mover el stock de esta sucursal");
        }
    }

    private Authentication authenticate(InventoryCaller caller) {
        return tokens.authenticationOf(caller.authorization())
                .orElseThrow(() -> new InventoryFacadeException(Kind.FORBIDDEN, "Falta una sesión válida"));
    }

    private static Map<String, Object> referenceBody(StockReferenceRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("referenceType", request.referenceType());
        body.put("referenceId", request.referenceId());
        if (request.reason() != null) {
            body.put("reason", request.reason());
        }
        return body;
    }

    private static ReservationApplicationService.ReferenceCommand referenceCommand(StockReferenceRequest request,
                                                                                   Authentication authentication,
                                                                                   InventoryCaller caller) {
        return new ReservationApplicationService.ReferenceCommand(request.companyId(), request.branchId(),
                request.referenceType(), request.referenceId(), request.reason(), authentication.getName(),
                correlation(caller));
    }

    private static String correlation(InventoryCaller caller) {
        String id = caller.correlationId();
        return (id == null || id.isBlank()) ? "cor_" + UUID.randomUUID().toString().substring(0, 8) : id;
    }

    /**
     * Ejecuta una operación con la misma regla de llaves que el filtro HTTP: una llave nueva reclama y guarda el resultado,
     * una repetida con el mismo cuerpo repite la respuesta sin ejecutar, y con otro cuerpo se rechaza. Un 5xx libera la llave.
     */
    private void run(InventoryCaller caller, String companyId, String key, Object body, Consumer<Authentication> action) {
        Authentication authentication = authenticate(caller);
        boolean keyed = key != null && !key.isBlank();
        InventoryIdempotencyService.ClaimResult claim = null;
        if (keyed) {
            claim = idempotency.claim(companyId, authentication.getName(), key.trim(), json(body));
            if (claim.isConflict()) {
                throw new InventoryFacadeException(Kind.REJECTED,
                        "Idempotency key reused with different request payload or concurrent execution");
            }
            if (claim.isCompleted()) {
                replay(claim.cachedStatus(), claim.cachedResponseBody());
                return;
            }
        }
        try {
            action.accept(authentication);
        } catch (InventoryFacadeException | InventoryApplicationException | InventoryDomainException e) {
            InventoryFacadeException failure = e instanceof InventoryFacadeException f ? f : facadeException(e);
            if (claim != null) {
                idempotency.complete(claim.id(), statusOf(failure), errorBody(e, failure));
            }
            throw failure;
        } catch (RuntimeException e) {
            log.error("Falla inesperada en la API de inventario", e);
            if (claim != null) {
                idempotency.release(claim.id());
            }
            throw e;
        }
        if (claim != null) {
            idempotency.complete(claim.id(), 200, "{}");
        }
    }

    private InventoryFacadeException facadeException(RuntimeException e) {
        if (e instanceof InventoryApplicationException application) {
            return new InventoryFacadeException(application.kind() == InventoryApplicationException.Kind.NOT_FOUND
                    ? Kind.NOT_FOUND : Kind.REJECTED, e.getMessage());
        }
        String message = e.getMessage() == null ? "" : e.getMessage();
        return new InventoryFacadeException(message.startsWith(INSUFFICIENT_STOCK) ? Kind.INSUFFICIENT_STOCK : Kind.REJECTED,
                message);
    }

    /** El estado HTTP que daría la ruta equivalente, que es lo que se recuerda con la llave. */
    private static int statusOf(InventoryFacadeException e) {
        return switch (e.kind()) {
            case FORBIDDEN -> 403;
            case NOT_FOUND -> 404;
            case REJECTED -> 409;
            case INSUFFICIENT_STOCK -> 422;
        };
    }

    private String errorBody(RuntimeException cause, InventoryFacadeException failure) {
        String code = cause instanceof InventoryDomainException || failure.kind() == Kind.INSUFFICIENT_STOCK
                ? "INVENTORY_DOMAIN_RULE_VIOLATION" : "INVENTORY_OPERATION_REJECTED";
        return json(Map.of("code", code, "message", String.valueOf(failure.getMessage())));
    }

    private void replay(Integer status, String body) {
        if (status == null || status < 400) {
            return;
        }
        String message = "";
        try {
            JsonNode node = mapper.readTree(body == null ? "{}" : body).path("message");
            message = node.isTextual() ? node.asText() : "";
        } catch (java.io.IOException ignored) {
            // Un cuerpo que no es JSON se trata como sin mensaje.
        }
        Kind kind = switch (status) {
            case 403 -> Kind.FORBIDDEN;
            case 404 -> Kind.NOT_FOUND;
            case 422 -> message.startsWith(INSUFFICIENT_STOCK) ? Kind.INSUFFICIENT_STOCK : Kind.REJECTED;
            default -> Kind.REJECTED;
        };
        throw new InventoryFacadeException(kind, message);
    }

    private String json(Object value) {
        try {
            return mapper.writeValueAsString(value);
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            throw new IllegalStateException("No se pudo escribir el cuerpo de la operación", e);
        }
    }
}
