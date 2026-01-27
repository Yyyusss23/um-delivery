package com.umdelivery.api.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.HashMap;
import java.util.Map;

@RestController
public class BuildInfoController {

    @GetMapping("/build-info")
    public Map<String, String> getBuildInfo() {
        Map<String, String> info = new HashMap<>();
        info.put("status", "online");
        info.put("service", "um-delivery-api");
        info.put("version", "1.0.0");
        return info;
    }
}
