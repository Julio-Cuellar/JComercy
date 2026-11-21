/** Infraestructura de sales: REST, persistencia, mensajería y configuración. Módulo abierto: Spring y JPA usan reflexión. */
open module com.jcode.jcomercy.sales.infra {
    requires com.jcode.jcomercy.core;
    requires com.jcode.jcomercy.resourcesecurity;
    requires com.jcode.jcomercy.inventory.api;
    requires java.sql;
    requires com.jcode.jcomercy.sales.application;
    requires com.fasterxml.jackson.core;
    requires com.fasterxml.jackson.databind;
    requires flyway.core;
    requires jakarta.validation;
    requires org.slf4j;
    requires spring.amqp;
    requires spring.beans;
    requires spring.boot;
    requires spring.boot.autoconfigure;
    requires spring.context;
    requires spring.jdbc;
    requires spring.rabbit;
    requires spring.security.config;
    requires spring.security.core;
    requires spring.security.web;
    requires spring.tx;
    requires spring.web;
    requires spring.webmvc;
}
