package com.jcode.jcomercy.app;

import com.jcode.jcomercy.companymanagement.application.dto.AccountDto;
import com.jcode.jcomercy.companymanagement.application.dto.BranchDto;
import com.jcode.jcomercy.companymanagement.application.dto.CompanyDto;
import com.jcode.jcomercy.companymanagement.application.service.AccountApplicationService;
import com.jcode.jcomercy.companymanagement.application.service.BranchApplicationService;
import com.jcode.jcomercy.companymanagement.application.service.CompanyApplicationService;
import com.jcode.jcomercy.companymanagement.infra.security.JwtTokenService;
import com.jcode.jcomercy.inventory.application.service.ProductApplicationService;
import com.jcode.jcomercy.inventory.application.service.StockApplicationService;
import com.jcode.jcomercy.inventory.application.service.WarehouseApplicationService;
import com.jcode.jcomercy.inventory.domain.model.product.Product;
import com.jcode.jcomercy.inventory.domain.model.product.ProductTrackingMode;
import com.jcode.jcomercy.inventory.domain.model.stock.InventoryStatus;
import com.jcode.jcomercy.inventory.domain.model.warehouse.LocationKind;
import com.jcode.jcomercy.inventory.domain.model.warehouse.LocationType;
import com.jcode.jcomercy.inventory.domain.model.warehouse.Warehouse;
import com.jcode.jcomercy.inventory.domain.model.warehouse.WarehouseType;
import com.jcode.jcomercy.sales.application.port.InventoryGatewayPort.Caller;
import com.jcode.jcomercy.sales.application.service.PriceApplicationService;
import com.jcode.jcomercy.sales.application.service.SaleCheckoutService;
import com.jcode.jcomercy.sales.domain.model.sale.Payment;
import com.jcode.jcomercy.sales.domain.model.sale.PaymentMethod;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Carga datos de demostración solo cuando se habilita explícitamente en desarrollo. */
@Component
@ConditionalOnProperty(name = "jcomercy.development.seed.enabled", havingValue = "enabled")
public class DevelopmentDataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DevelopmentDataSeeder.class);
    private static final String ACTOR = "jcomercy-development-seed";
    private static final String CORRELATION_ID = "jcomercy-development-seed";

    private final JdbcTemplate jdbc;
    private final String email;
    private final String password;
    private final AccountApplicationService accounts;
    private final CompanyApplicationService companies;
    private final BranchApplicationService branches;
    private final WarehouseApplicationService warehouses;
    private final ProductApplicationService products;
    private final StockApplicationService stock;
    private final PriceApplicationService prices;
    private final SaleCheckoutService sales;
    private final JwtTokenService tokens;

    public DevelopmentDataSeeder(JdbcTemplate jdbc,
                                 org.springframework.core.env.Environment environment,
                                 AccountApplicationService accounts,
                                 CompanyApplicationService companies,
                                 BranchApplicationService branches,
                                 WarehouseApplicationService warehouses,
                                 ProductApplicationService products,
                                 StockApplicationService stock,
                                 PriceApplicationService prices,
                                 SaleCheckoutService sales,
                                 JwtTokenService tokens) {
        this.jdbc = jdbc;
        this.email = environment.getProperty("jcomercy.development.seed.email", "demo@jcomercy.local");
        this.password = environment.getProperty("jcomercy.development.seed.password", "JComercyDemo123!");
        this.accounts = accounts;
        this.companies = companies;
        this.branches = branches;
        this.warehouses = warehouses;
        this.products = products;
        this.stock = stock;
        this.prices = prices;
        this.sales = sales;
        this.tokens = tokens;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Integer existing = jdbc.queryForObject(
            "select count(*) from company_management.owner_person where lower(email) = lower(?)", Integer.class, email);
        if (existing != null && existing > 0) {
            log.info("Datos de desarrollo ya cargados para la cuenta configurada; no se duplican.");
            return;
        }

        AccountDto account = accounts.registerAccount("Cuenta de demostración", "Alex", "Comercio",
            LocalDate.of(1990, 1, 1), "DEMA900101ABC", "5550000100", email,
            "Ciudad de México", "Av. Comercio 100", password, CORRELATION_ID, key("account"));
        CompanyDto company = companies.createCompany(account.publicAccountId(), "Comercio Semilla S.A. de C.V.",
            "Comercio Semilla", "CSE900101ABC", "601", LocalDate.of(2020, 1, 1), "5550000100",
            "empresa@jcomercy.local", "https://jcomercy.local", "https://jcomercy.local/logo.png",
            "Av. Comercio", "100", "", "Centro", "06000", "Cuauhtémoc", "Ciudad de México", "México",
            account.publicAccountId(), CORRELATION_ID, key("company"));
        companies.activateCompanyForAccount(account.publicAccountId(), company.publicCompanyId(),
            account.publicAccountId(), CORRELATION_ID, key("company-activation"));

        BranchDto branch = branches.createBranch(company.publicCompanyId(), "MATRIZ", "Matriz Semilla", true,
            "Av. Comercio", "100", "", "Centro", "06000", "Cuauhtémoc", "Ciudad de México", "México",
            "5550000100", account.publicAccountId(), CORRELATION_ID, key("branch"));
        branches.activateBranch(company.publicCompanyId(), branch.publicBranchId(), account.publicAccountId(),
            CORRELATION_ID, key("branch-activation"));

        Warehouse warehouse = warehouses.createBranchWarehouse(company.publicCompanyId(), branch.publicBranchId(),
            new WarehouseApplicationService.CreateBranchWarehouseCommand("ALM-SEMILLA", "Almacén de la matriz",
                WarehouseType.GENERAL, true, "Av. Comercio 100", "5550000100", "empresa@jcomercy.local",
                null, "America/Mexico_City", "MXN", account.publicAccountId()));
        warehouse = warehouses.activate(warehouse.id(), account.publicAccountId());
        var location = warehouses.createLocation(new WarehouseApplicationService.CreateLocationCommand(
            warehouse.id(), null, "EST-A-01", "Estante A · Nivel 1", LocationType.INTERNAL,
            null, null, LocationKind.STORAGE));
        var secondLocation = warehouses.createLocation(new WarehouseApplicationService.CreateLocationCommand(
            warehouse.id(), null, "EST-B-01", "Estante B · Nivel 1", LocationType.INTERNAL,
            null, null, LocationKind.STORAGE));

        Product coffee = createProduct(company.publicCompanyId(), "SEMILLA-CAFE-001", "Café de la casa", "PZA");
        Product tea = createProduct(company.publicCompanyId(), "SEMILLA-TE-001", "Té de temporada", "PZA");
        receive(company.publicCompanyId(), branch.publicBranchId(), warehouse, location, coffee, 24, "24");
        receive(company.publicCompanyId(), branch.publicBranchId(), warehouse, secondLocation, tea, 18, "18");
        prices.setPrice(new PriceApplicationService.SetPriceCommand(company.publicCompanyId(), coffee.id(),
            new BigDecimal("85.00"), "MXN", account.publicAccountId()));
        prices.setPrice(new PriceApplicationService.SetPriceCommand(company.publicCompanyId(), tea.id(),
            new BigDecimal("55.00"), "MXN", account.publicAccountId()));

        String companyToken = tokens.issueCompanyToken(account.publicAccountId(), company.publicCompanyId(),
            List.of("*"), List.of(branch.publicBranchId()));
        var caller = new Caller("Bearer " + companyToken, CORRELATION_ID);
        sales.checkout(new SaleCheckoutService.CheckoutCommand(company.publicCompanyId(), branch.publicBranchId(),
            warehouse.id(), List.of(new SaleCheckoutService.LineInput(coffee.id(), BigDecimal.ONE),
            new SaleCheckoutService.LineInput(tea.id(), BigDecimal.ONE)),
            List.of(new Payment(PaymentMethod.CASH, new BigDecimal("140.00"), null)), account.publicAccountId(),
            key("sale"), caller));
        log.info("Datos de desarrollo cargados: empresa, matriz, almacén, productos, existencias y una venta.");
    }

    private Product createProduct(String companyId, String sku, String name, String unit) {
        return products.create(new ProductApplicationService.CreateProductCommand(companyId, sku, name,
            "BEBIDAS", unit, null, unit, null, null, ProductTrackingMode.NONE, false));
    }

    private void receive(String companyId, String branchId, Warehouse warehouse,
                         com.jcode.jcomercy.inventory.domain.model.warehouse.WarehouseLocation location,
                         Product product, int quantity, String reference) {
        stock.receive(new StockApplicationService.ReceiveCommand(companyId, branchId, warehouse.id(),
            location.id(), product.id(), BigDecimal.valueOf(quantity), "PZA", new BigDecimal("30.00"),
            null, null, null, InventoryStatus.AVAILABLE, "DEVELOPMENT_SEED", reference, ACTOR, CORRELATION_ID));
    }

    private static String key(String action) {
        return "development-seed-" + action + "-" + UUID.randomUUID();
    }
}
