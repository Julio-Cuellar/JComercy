package com.jcode.jcomercy.companymanagement.infra;

import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.context.annotation.Import;

/** La aplicación de prueba de company-management: carga solo su módulo y su esquema, sin los demás. */
@SpringBootConfiguration
@EnableAutoConfiguration
@Import(CompanyManagementModule.class)
public class CompanyManagementTestApplication {
}
