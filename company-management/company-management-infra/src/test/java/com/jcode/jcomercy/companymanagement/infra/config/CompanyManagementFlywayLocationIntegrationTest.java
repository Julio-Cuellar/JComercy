package com.jcode.jcomercy.companymanagement.infra.config;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class CompanyManagementFlywayLocationIntegrationTest {
    @Autowired private Flyway flyway;

    @Test
    void migratesOnlyItsOwnScriptsAndDoesNotReapplyAppliedMigrations() throws Exception {
        assertThat(flyway.getConfiguration().getLocations())
                .extracting(Object::toString).containsExactly("classpath:db/migration/company_management");
        assertThat(new PathMatchingResourcePatternResolver().getResources("classpath:db/migration/V*.sql"))
                .isEmpty();
        assertThat(flyway.migrate().migrationsExecuted).isZero();
        assertThat(flyway.info().pending()).isEmpty();
    }
}
