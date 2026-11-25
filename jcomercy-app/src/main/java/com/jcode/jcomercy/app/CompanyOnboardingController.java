package com.jcode.jcomercy.app;

import com.jcode.jcomercy.companymanagement.domain.exception.UnauthorizedAccessException;
import com.jcode.jcomercy.companymanagement.infra.security.RequiresPermission;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.security.Principal;

@RestController
@RequestMapping("/api/v1/accounts/{publicAccountId}/company-onboarding")
public class CompanyOnboardingController {
    private final CompanyOnboardingService onboarding;

    public CompanyOnboardingController(CompanyOnboardingService onboarding) {
        this.onboarding = onboarding;
    }

    @PostMapping
    @RequiresPermission(value = "companies.create", action = "crear la empresa")
    public ResponseEntity<CompanyOnboardingService.OnboardingResult> create(
        @PathVariable String publicAccountId,
        @RequestBody CompanyOnboardingService.OnboardingRequest request,
        @RequestHeader("Idempotency-Key") String idempotencyKey,
        Principal principal,
        @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId
    ) {
        if (request == null || request.company() == null || request.company().fiscalAddress() == null
            || request.headOffice() == null || request.headOffice().address() == null) {
            throw new IllegalArgumentException("Completa los datos de la empresa y de la matriz.");
        }
        if (principal == null || principal.getName() == null || principal.getName().isBlank()) {
            throw new UnauthorizedAccessException("Inicia sesión con la cuenta que registrará la empresa.");
        }
        var result = onboarding.create(publicAccountId, request, principal.getName(), correlationId, idempotencyKey);
        return ResponseEntity.created(URI.create("/api/v1/companies/" + result.company().publicCompanyId()))
            .body(result);
    }
}
