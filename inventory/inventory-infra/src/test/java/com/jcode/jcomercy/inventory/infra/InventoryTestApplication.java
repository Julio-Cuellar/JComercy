package com.jcode.jcomercy.inventory.infra;

import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.context.annotation.Import;

/** La aplicación de prueba de inventario: carga solo su módulo y su esquema, sin los demás. */
@SpringBootConfiguration
@EnableAutoConfiguration
@Import(InventoryModule.class)
public class InventoryTestApplication {
}
