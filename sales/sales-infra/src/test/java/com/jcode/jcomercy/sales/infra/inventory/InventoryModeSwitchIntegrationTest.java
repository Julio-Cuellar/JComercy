package com.jcode.jcomercy.sales.infra.inventory;

import com.jcode.jcomercy.inventory.api.InventoryFacade;
import com.jcode.jcomercy.sales.application.port.InventoryGatewayPort;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Bean;
import org.springframework.boot.test.context.TestConfiguration;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * El interruptor de la transición (D7): {@code sales.inventory.mode} elige cómo habla Ventas con Inventario. Sin él, o con
 * {@code http}, llama por la red como hasta ahora; con {@code in-process}, usa la API de inventario del mismo proceso.
 */
class InventoryModeSwitchIntegrationTest {

    @Nested
    @SpringBootTest
    class ByDefault {
        @Autowired private InventoryGatewayPort gateway;

        @Test
        @DisplayName("Sin configurar, Ventas habla con inventario por HTTP")
        void httpIsTheDefault() {
            assertThat(gateway).isInstanceOf(HttpInventoryGateway.class);
        }
    }

    @Nested
    @SpringBootTest(properties = "sales.inventory.mode=in-process")
    class InProcess {
        @Autowired private InventoryGatewayPort gateway;

        @TestConfiguration
        static class FakeInventory {
            @Bean
            InventoryFacade inventoryFacade() {
                return new FakeInventoryFacade();
            }
        }

        @Test
        @DisplayName("Con mode=in-process, Ventas usa la API de inventario del mismo proceso")
        void inProcessUsesTheFacade() {
            assertThat(gateway).isInstanceOf(InProcessInventoryGateway.class);
        }
    }
}
