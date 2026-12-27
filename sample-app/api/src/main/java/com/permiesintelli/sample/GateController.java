package com.permiesintelli.sample;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class GateController {
  private final GateRepository gates;

  public GateController(GateRepository gates) {
    this.gates = gates;
  }

  @GetMapping("/api/gates")
  public List<Gate> list() {
    return gates.findAll();
  }

  @GetMapping("/api/gates/{position}")
  public Gate one(@PathVariable("position") int position) {
    return gates.findAll().stream()
        .filter(gate -> gate.position() == position)
        .findFirst()
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
  }
}
