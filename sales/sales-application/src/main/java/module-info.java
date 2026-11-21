module com.jcode.jcomercy.sales.application {
    requires transitive com.jcode.jcomercy.sales.domain;
    requires spring.tx;
    requires org.slf4j;

    exports com.jcode.jcomercy.sales.application.exception;
    exports com.jcode.jcomercy.sales.application.port;
    exports com.jcode.jcomercy.sales.application.service
            to com.jcode.jcomercy.sales.infra;
}
