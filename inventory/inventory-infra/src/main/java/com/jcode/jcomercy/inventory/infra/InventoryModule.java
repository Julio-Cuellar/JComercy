package com.jcode.jcomercy.inventory.infra;

import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.AutoConfigurationExcludeFilter;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.boot.context.TypeExcludeFilter;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.FilterType;
import org.springframework.context.annotation.FullyQualifiedAnnotationBeanNameGenerator;

/**
 * Todo lo de inventario que una aplicación necesita para cargarlo: qué escanear, qué entidades y repositorios y, en el
 * mismo paquete, sus migraciones, su seguridad y sus tareas programadas. La aplicación única la importa; ya no es
 * arrancable por sí sola. Los beans se nombran con su clase completa, porque los módulos repiten nombres sencillos
 * (por ejemplo, dos {@code GraphQlRateLimitFilter}).
 */
@Configuration(proxyBeanMethods = false)
@ComponentScan(basePackageClasses = InventoryModule.class, nameGenerator = FullyQualifiedAnnotationBeanNameGenerator.class,
        excludeFilters = {
                @ComponentScan.Filter(type = FilterType.CUSTOM, classes = TypeExcludeFilter.class),
                @ComponentScan.Filter(type = FilterType.CUSTOM, classes = AutoConfigurationExcludeFilter.class),
                @ComponentScan.Filter(type = FilterType.ANNOTATION, classes = SpringBootConfiguration.class)})
@EntityScan(basePackages = "com.jcode.jcomercy.inventory.infra.persistence.entity")
@EnableJpaRepositories(basePackages = "com.jcode.jcomercy.inventory.infra.persistence.repository")
@EnableScheduling
public class InventoryModule {
}
