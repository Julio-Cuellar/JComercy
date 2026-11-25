package com.jcode.jcomercy.app;

import com.jcode.jcomercy.companymanagement.infra.CompanyManagementModule;
import com.jcode.jcomercy.inventory.infra.InventoryModule;
import com.jcode.jcomercy.sales.infra.SalesModule;
import com.jcode.jcomercy.accounting.infra.AccountingModule;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Import;

/**
 * La única aplicación arrancable de JComercy. No escanea nada por su cuenta: importa la configuración de cada módulo
 * (company-management, inventario, ventas y contabilidad), que sabe qué escanear, qué entidades y repositorios cargar y qué migrar.
 */
@SpringBootApplication
@Import({CompanyManagementModule.class, InventoryModule.class, SalesModule.class, AccountingModule.class})
public class JcomercyApplication {

    public static void main(String[] args) {
        SpringApplication.run(JcomercyApplication.class, args);
    }
}
