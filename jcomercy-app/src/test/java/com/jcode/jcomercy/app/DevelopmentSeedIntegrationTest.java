package com.jcode.jcomercy.app;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = {
    "jcomercy.development.seed.enabled=enabled",
    "jcomercy.development.seed.email=semilla@jcomercy.test",
    "jcomercy.development.seed.password=ClaveSemilla123!"
})
@AutoConfigureMockMvc
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class DevelopmentSeedIntegrationTest {

    @Autowired private JdbcTemplate jdbc;
    @Autowired private DevelopmentDataSeeder seeder;

    @Test
    void loadsOwnerCompanyWarehouseStockAndSalesWhenDevelopmentSeedIsEnabled() {
        assertThat(count("select count(*) from company_management.owner_person where email = ?", "semilla@jcomercy.test"))
            .isEqualTo(1);
        assertThat(count("select count(*) from company_management.company where trade_name = 'Comercio Semilla'"))
            .isEqualTo(1);
        assertThat(count("select count(*) from company_management.branch where name = 'Matriz Semilla'"))
            .isEqualTo(1);
        assertThat(count("select count(*) from inventory.warehouse where code = 'ALM-SEMILLA'"))
            .isEqualTo(1);
        assertThat(count("select count(*) from inventory.product where sku = 'SEMILLA-CAFE-001'"))
            .isEqualTo(1);
        assertThat(count("select count(*) from inventory.stock_balance b join inventory.product p on p.id = b.product_id where p.sku = 'SEMILLA-CAFE-001'"))
            .isEqualTo(1);
        assertThat(count("select count(*) from sales.sale"))
            .isGreaterThanOrEqualTo(1);
    }

    @Test
    void doesNotDuplicateTheDemoDataWhenStartupSeederRunsAgain() {
        seeder.run(new DefaultApplicationArguments());

        assertThat(count("select count(*) from company_management.owner_person where email = ?", "semilla@jcomercy.test"))
            .isEqualTo(1);
        assertThat(count("select count(*) from sales.sale"))
            .isEqualTo(1);
    }

    private int count(String sql, Object... args) {
        return jdbc.queryForObject(sql, Integer.class, args);
    }
}
