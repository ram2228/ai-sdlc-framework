package com.permiesintelli.sample;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class GateControllerTest {
  @Test
  void returnsTheGatesFromTheRepository() {
    var gate = new Gate(1, "Scope", "Are we building the right thing?");
    GateRepository repository = mock();
    when(repository.findAll()).thenReturn(List.of(gate));

    assertThat(new GateController(repository).list()).containsExactly(gate);
  }

  @Test
  void asksTheDatabaseAgainOnlyAfterSixtySeconds() {
    var start = Instant.parse("2026-01-01T00:00:00Z");
    var before = new Gate(1, "Scope", "Old question?");
    var after = new Gate(1, "Scope", "New question?");
    GateRepository repository = mock();
    Clock clock = mock();
    when(repository.findAll()).thenReturn(List.of(before), List.of(after));
    when(clock.instant()).thenReturn(start, start.plusSeconds(30), start.plusSeconds(90));
    var controller = new GateController(repository, clock);

    assertThat(controller.list()).containsExactly(before);
    assertThat(controller.list()).containsExactly(before);
    verify(repository, times(1)).findAll();
    assertThat(controller.list()).containsExactly(after);
  }
}
