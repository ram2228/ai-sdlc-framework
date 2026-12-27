package com.permiesintelli.sample;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class GateController {
  private static final Duration KEEP = Duration.ofSeconds(60);

  private final GateRepository gates;
  private final Clock clock;
  private List<Gate> kept;
  private Instant keptAt;

  @Autowired
  public GateController(GateRepository gates) {
    this(gates, Clock.systemUTC());
  }

  GateController(GateRepository gates, Clock clock) {
    this.gates = gates;
    this.clock = clock;
  }

  @GetMapping("/api/gates")
  public synchronized List<Gate> list() {
    var now = clock.instant();
    if (kept == null || !now.isBefore(keptAt.plus(KEEP))) {
      kept = gates.findAll();
    }
    keptAt = now;
    return kept;
  }
}
