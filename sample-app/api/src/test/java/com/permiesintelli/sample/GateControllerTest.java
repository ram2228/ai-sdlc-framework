package com.permiesintelli.sample;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import org.junit.jupiter.api.Test;

class GateControllerTest {
  @Test
  void returnsTheGatesFromTheRepository() {
    var gate = new Gate(1, "Scope", "Are we building the right thing?");
    GateRepository repository = mock();
    when(repository.findAll()).thenReturn(List.of(gate));

    assertThat(new GateController(repository).list("")).containsExactly(gate);
  }

  @Test
  void searchesOnlyWhenATextIsGiven() {
    var gate = new Gate(1, "Scope", "Are we building the right thing?");
    GateRepository repository = mock();
    when(repository.findByName("sco")).thenReturn(List.of(gate));

    assertThat(new GateController(repository).list("sco")).containsExactly(gate);
  }
}
