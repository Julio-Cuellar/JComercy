module com.jcode.jcomercy.companymanagement.application {
    requires transitive com.jcode.jcomercy.companymanagement.domain;
    requires spring.tx;

    exports com.jcode.jcomercy.companymanagement.application.dto;
    exports com.jcode.jcomercy.companymanagement.application.service
            to com.jcode.jcomercy.companymanagement.infra;
}
