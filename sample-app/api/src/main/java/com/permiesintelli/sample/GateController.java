package com.permiesintelli.sample;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class GateController {
  private final GateRepository gates;

  public GateController(GateRepository gates) {
    this.gates = gates;
  }

  @GetMapping("/api/gates")
  public List<Gate> list(@RequestParam(defaultValue = "") String name) {
    return name.isBlank() ? gates.findAll() : gates.findByName(name);
  }
}
