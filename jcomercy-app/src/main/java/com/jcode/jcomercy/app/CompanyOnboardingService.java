package com.jcode.jcomercy.app;

import com.jcode.jcomercy.companymanagement.application.dto.BranchDto;
import com.jcode.jcomercy.companymanagement.application.dto.CompanyDto;
import com.jcode.jcomercy.companymanagement.application.service.BranchApplicationService;
import com.jcode.jcomercy.companymanagement.application.service.CompanyApplicationService;
import com.jcode.jcomercy.companymanagement.application.service.IdempotencyRegistry;
import com.jcode.jcomercy.inventory.application.service.WarehouseApplicationService;
import com.jcode.jcomercy.inventory.domain.model.warehouse.Warehouse;
import com.jcode.jcomercy.inventory.domain.model.warehouse.WarehouseType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/** Coordinates the company, head office, and optional warehouse created for a new owner. */
@Service
public class CompanyOnboardingService {
    private final CompanyApplicationService companies;
    private final BranchApplicationService branches;
    private final WarehouseApplicationService warehouses;
    private final IdempotencyRegistry idempotency;

    public CompanyOnboardingService(CompanyApplicationService companies,
                                    BranchApplicationService branches,
                                    WarehouseApplicationService warehouses,
                                    IdempotencyRegistry idempotency) {
        this.companies = companies;
        this.branches = branches;
        this.warehouses = warehouses;
        this.idempotency = idempotency;
    }

    @Transactional
    public OnboardingResult create(String accountId, OnboardingRequest request, String actor,
                                   String correlationId, String idempotencyKey) {
        return idempotency.execute("company.onboarding:" + accountId, idempotencyKey, () -> {
            CompanyDetails company = request.company();
            Address address = company.fiscalAddress();
            CompanyDto createdCompany = companies.createCompany(accountId, company.legalName(), company.tradeName(),
                company.rfc(), company.taxRegime(), company.incorporationDate(), company.phone(), company.email(),
                company.website(), company.logoUrl(), address.calle(), address.numeroExterior(), address.numeroInterior(),
                address.colonia(), address.codigoPostal(), address.municipioAlcaldia(), address.estado(), address.pais(),
                actor, correlationId, idempotencyKey + ":company");

            Address headOfficeAddress = request.headOffice().address();
            BranchDto headOffice = branches.createBranch(createdCompany.publicCompanyId(), "MATRIZ",
                request.headOffice().name(), true, headOfficeAddress.calle(), headOfficeAddress.numeroExterior(),
                headOfficeAddress.numeroInterior(), headOfficeAddress.colonia(), headOfficeAddress.codigoPostal(),
                headOfficeAddress.municipioAlcaldia(), headOfficeAddress.estado(), headOfficeAddress.pais(),
                request.headOffice().phoneNumber(), actor, correlationId, idempotencyKey + ":head-office");
            headOffice = branches.activateBranch(createdCompany.publicCompanyId(), headOffice.publicBranchId(), actor,
                correlationId, idempotencyKey + ":head-office-activation");

            Warehouse warehouse = null;
            if (request.hasOwnWarehouse()) {
                warehouse = warehouses.createBranchWarehouse(createdCompany.publicCompanyId(), headOffice.publicBranchId(),
                    new WarehouseApplicationService.CreateBranchWarehouseCommand("MATRIZ", "Almacén de la matriz",
                        WarehouseType.GENERAL, true, null, request.headOffice().phoneNumber(), company.email(), null,
                        "America/Mexico_City", "MXN", actor));
                warehouse = warehouses.activate(warehouse.id(), actor);
            }
            return new OnboardingResult(createdCompany, headOffice, warehouse);
        });
    }

    public record OnboardingRequest(CompanyDetails company, HeadOfficeDetails headOffice, boolean hasOwnWarehouse) { }
    public record CompanyDetails(String legalName, String tradeName, String rfc, String taxRegime,
                                 LocalDate incorporationDate, String phone, String email, String website,
                                 String logoUrl, Address fiscalAddress) { }
    public record HeadOfficeDetails(String name, String phoneNumber, Address address) { }
    public record Address(String calle, String numeroExterior, String numeroInterior, String colonia,
                          String codigoPostal, String municipioAlcaldia, String estado, String pais) { }
    public record OnboardingResult(CompanyDto company, BranchDto headOffice, Warehouse warehouse) { }
}
