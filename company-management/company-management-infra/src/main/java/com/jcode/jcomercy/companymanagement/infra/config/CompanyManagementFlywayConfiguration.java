package com.jcode.jcomercy.companymanagement.infra.config;

import org.flywaydb.core.Flyway;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationInitializer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;

@Configuration
public class CompanyManagementFlywayConfiguration {
    @Bean(name = "companyManagementFlyway")
    Flyway companyManagementFlyway(DataSource dataSource) {
        return Flyway.configure()
                .dataSource(dataSource)
                .schemas("company_management")
                .baselineOnMigrate(true)
                .locations("classpath:db/migration/company_management")
                .load();
    }

    @Bean(name = "companyManagementFlywayMigrationInitializer")
    FlywayMigrationInitializer companyManagementFlywayMigrationInitializer(
            @org.springframework.beans.factory.annotation.Qualifier("companyManagementFlyway") Flyway flyway) {
        return new FlywayMigrationInitializer(flyway);
    }
}
