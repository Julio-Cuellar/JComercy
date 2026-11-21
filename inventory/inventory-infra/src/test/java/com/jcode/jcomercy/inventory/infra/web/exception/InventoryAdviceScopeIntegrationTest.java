package com.jcode.jcomercy.inventory.infra.web.exception;

import com.jcode.jcomercy.inventory.domain.exception.InventoryDomainException;
import com.jcode.jcomercy.probe.otro.InventoryProbeController;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc(addFilters = false)
@Import({ InventoryAdviceScopeIntegrationTest.Controllers.class, InventoryProbeController.class })
class InventoryAdviceScopeIntegrationTest {
    @Autowired private MockMvc mockMvc;

    @Test
    void doesNotHandleExceptionsFromControllersOutsideTheModule() {
        assertThatThrownBy(() -> mockMvc.perform(get("/probe/inventory/boom")))
                .isInstanceOf(ServletException.class)
                .hasRootCauseInstanceOf(IllegalStateException.class)
                .hasRootCauseMessage("foreign controller failure");
    }

    @Test
    void keepsTheExistingDomainErrorResponseForItsOwnControllers() throws Exception {
        mockMvc.perform(get("/probe/inventory/domain-boom"))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.code").value("INVENTORY_DOMAIN_RULE_VIOLATION"))
                .andExpect(jsonPath("$.message").value("domain rule from inventory"));
    }

    @TestConfiguration
    static class Controllers {
        @Bean DomainFailureController domainFailureController() { return new DomainFailureController(); }
    }

    @RestController
    static class DomainFailureController {
        @GetMapping("/probe/inventory/domain-boom")
        public void boom() { throw new InventoryDomainException("domain rule from inventory"); }
    }
}
