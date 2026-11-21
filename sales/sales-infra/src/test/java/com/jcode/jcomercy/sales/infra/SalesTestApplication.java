package com.jcode.jcomercy.sales.infra;

import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.context.annotation.Import;

/** La aplicación de prueba de ventas: carga solo su módulo y su esquema, sin los demás. */
@SpringBootConfiguration
@EnableAutoConfiguration
@Import(SalesModule.class)
public class SalesTestApplication {
}
