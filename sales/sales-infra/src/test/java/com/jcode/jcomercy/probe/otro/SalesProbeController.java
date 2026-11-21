package com.jcode.jcomercy.probe.otro;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SalesProbeController {
    @GetMapping("/probe/sales/boom")
    public void boom() { throw new IllegalStateException("foreign controller failure"); }
}
