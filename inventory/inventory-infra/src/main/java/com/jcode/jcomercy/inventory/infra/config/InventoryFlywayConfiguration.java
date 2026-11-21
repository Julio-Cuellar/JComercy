package com.jcode.jcomercy.inventory.infra.config;

import org.flywaydb.core.Flyway;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationInitializer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;

@Configuration
public class InventoryFlywayConfiguration {
    @Bean(name = "inventoryFlyway")
    Flyway inventoryFlyway(DataSource dataSource) {
        return Flyway.configure()
                .dataSource(dataSource)
                .schemas("inventory")
                .defaultSchema("inventory")
                .baselineOnMigrate(true)
                .locations("classpath:db/migration/inventory")
                .load();
    }

    @Bean(name = "inventoryFlywayMigrationInitializer")
    FlywayMigrationInitializer inventoryFlywayMigrationInitializer(@Qualifier("inventoryFlyway") Flyway flyway) {
        return new FlywayMigrationInitializer(flyway);
    }
}
