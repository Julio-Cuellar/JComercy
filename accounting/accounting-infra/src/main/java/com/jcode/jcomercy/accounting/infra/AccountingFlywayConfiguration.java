package com.jcode.jcomercy.accounting.infra;

import org.flywaydb.core.Flyway;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationInitializer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import javax.sql.DataSource;

@Configuration
public class AccountingFlywayConfiguration {
 @Bean(name="accountingFlyway") Flyway accountingFlyway(DataSource dataSource) {
  return Flyway.configure().dataSource(dataSource).schemas("accounting").defaultSchema("accounting").baselineOnMigrate(true).locations("classpath:db/migration/accounting").load();
 }
 @Bean(name="accountingFlywayMigrationInitializer") FlywayMigrationInitializer initializer(@Qualifier("accountingFlyway") Flyway flyway) { return new FlywayMigrationInitializer(flyway); }
}
