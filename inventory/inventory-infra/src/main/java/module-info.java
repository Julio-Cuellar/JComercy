/** Infraestructura de inventory: REST, persistencia, mensajería y configuración. Módulo abierto: Spring y JPA usan reflexión. */
open module com.jcode.jcomercy.inventory.infra {
    requires com.jcode.jcomercy.core;
    requires com.jcode.jcomercy.resourcesecurity;
    requires com.jcode.jcomercy.inventory.api;
    requires com.jcode.jcomercy.inventory.application;
    requires com.fasterxml.jackson.core;
    requires com.fasterxml.jackson.databind;
    requires flyway.core;
    requires com.graphqljava;
    requires jakarta.persistence;
    requires jakarta.validation;
    requires org.apache.tomcat.embed.core;
    requires org.slf4j;
    requires reactor.core;
    requires spring.amqp;
    requires spring.beans;
    requires spring.boot;
    requires spring.boot.autoconfigure;
    requires spring.context;
    requires spring.core;
    requires spring.data.commons;
    requires spring.data.jpa;
    requires spring.data.redis;
    requires spring.graphql;
    requires spring.jdbc;
    requires spring.rabbit;
    requires spring.security.config;
    requires spring.security.core;
    requires spring.security.web;
    requires spring.tx;
    requires spring.web;
    requires spring.webmvc;
}
