/** Filtro JWT de lectura y autorización por permisos, compartidos por los servicios que no emiten el token. */
open module com.jcode.jcomercy.resourcesecurity {
    requires com.jcode.jcomercy.core;
    requires jakarta.servlet;
    requires jjwt.api;
    requires org.slf4j;
    requires spring.beans;
    requires spring.context;
    requires spring.core;
    requires spring.boot;
    requires spring.security.config;
    requires spring.security.core;
    requires spring.security.web;
    requires spring.web;

    exports com.jcode.jcomercy.resourcesecurity;
}
