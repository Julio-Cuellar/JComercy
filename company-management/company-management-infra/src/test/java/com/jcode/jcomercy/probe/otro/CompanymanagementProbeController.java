package com.jcode.jcomercy.probe.otro;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CompanymanagementProbeController {
    @GetMapping("/probe/company_management/boom")
    public void boom() { throw new IllegalStateException("foreign controller failure"); }
}
