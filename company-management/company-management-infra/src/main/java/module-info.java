/** Infraestructura de company-management: REST, persistencia, mensajería y configuración. Módulo abierto: Spring y JPA usan reflexión. */
open module com.jcode.jcomercy.companymanagement.infra {
    requires com.jcode.jcomercy.core;
    requires com.jcode.jcomercy.companymanagement.application;
    requires com.jcode.jcomercy.resourcesecurity;
    requires com.fasterxml.jackson.core;
    requires com.fasterxml.jackson.databind;
    requires flyway.core;
    requires com.graphqljava;
    requires com.rabbitmq.client;
    requires jakarta.annotation;
    requires jakarta.persistence;
    requires jakarta.validation;
    requires jjwt.api;
    requires org.apache.tomcat.embed.core;
    requires org.slf4j;
    requires reactor.core;
    requires spring.amqp;
    requires spring.beans;
    requires spring.boot;
    requires spring.boot.autoconfigure;
    requires spring.context;
    requires spring.context.support;
    requires spring.core;
    requires spring.data.commons;
    requires spring.data.jpa;
    requires spring.data.redis;
    requires spring.graphql;
    requires spring.jdbc;
    requires spring.rabbit;
    requires spring.security.config;
    requires spring.security.core;
    requires spring.security.crypto;
    requires spring.security.web;
    requires spring.tx;
    requires spring.web;
    requires spring.webmvc;
}
