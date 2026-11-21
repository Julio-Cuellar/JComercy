module com.jcode.jcomercy.inventory.application {
    requires transitive com.jcode.jcomercy.inventory.domain;
    requires spring.tx;
    requires org.slf4j;

    exports com.jcode.jcomercy.inventory.application.exception;
    exports com.jcode.jcomercy.inventory.application.service
            to com.jcode.jcomercy.inventory.infra;
}
