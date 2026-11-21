package com.jcode.jcomercy.probe.otro;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** Un controlador de otro módulo (solo para pruebas) que comparte el prefijo de las empresas y nombra su variable igual. */
@RestController
public class ForeignProbeController {

    @GetMapping("/api/v1/companies/{publicCompanyId}/probe")
    public String probe(@PathVariable String publicCompanyId) {
        return "probe-ok";
    }
}
