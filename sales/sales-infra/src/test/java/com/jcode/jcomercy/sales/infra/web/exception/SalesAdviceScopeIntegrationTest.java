package com.jcode.jcomercy.sales.infra.web.exception;

import com.jcode.jcomercy.sales.domain.exception.SalesDomainException;
import com.jcode.jcomercy.probe.otro.SalesProbeController;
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
@Import({ SalesAdviceScopeIntegrationTest.Controllers.class, SalesProbeController.class })
class SalesAdviceScopeIntegrationTest {
    @Autowired private MockMvc mockMvc;

    @Test
    void doesNotHandleExceptionsFromControllersOutsideTheModule() {
        assertThatThrownBy(() -> mockMvc.perform(get("/probe/sales/boom")))
                .isInstanceOf(ServletException.class)
                .hasRootCauseInstanceOf(IllegalStateException.class)
                .hasRootCauseMessage("foreign controller failure");
    }

    @Test
    void keepsTheExistingDomainErrorResponseForItsOwnControllers() throws Exception {
        mockMvc.perform(get("/probe/sales/domain-boom"))
                .andExpect(status().is(400))
                .andExpect(jsonPath("$.code").value("SALES_RULE_VIOLATION"))
                .andExpect(jsonPath("$.message").value("domain rule from sales"));
    }

    @TestConfiguration
    static class Controllers {
        @Bean DomainFailureController domainFailureController() { return new DomainFailureController(); }
    }

    @RestController
    static class DomainFailureController {
        @GetMapping("/probe/sales/domain-boom")
        public void boom() { throw new SalesDomainException("domain rule from sales"); }
    }
}
