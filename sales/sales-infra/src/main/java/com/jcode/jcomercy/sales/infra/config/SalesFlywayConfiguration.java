package com.jcode.jcomercy.sales.infra.config;

import org.flywaydb.core.Flyway;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationInitializer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;

@Configuration
public class SalesFlywayConfiguration {
    @Bean(name = "salesFlyway")
    Flyway salesFlyway(DataSource dataSource) {
        return Flyway.configure()
                .dataSource(dataSource)
                .schemas("sales")
                .defaultSchema("sales")
                .baselineOnMigrate(true)
                .locations("classpath:db/migration/sales")
                .load();
    }

    @Bean(name = "salesFlywayMigrationInitializer")
    FlywayMigrationInitializer salesFlywayMigrationInitializer(@Qualifier("salesFlyway") Flyway flyway) {
        return new FlywayMigrationInitializer(flyway);
    }
}
