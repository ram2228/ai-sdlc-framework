package com.permiesintelli.sample.activity;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class ActivityLogTest {
  private final List<String> lines = new ArrayList<>();
  private final ActivityLog log =
      new ActivityLog(
          Clock.fixed(Instant.parse("2026-01-01T10:00:00Z"), ZoneOffset.UTC), lines::add);

  private String lineFor(Map<String, ?> details) {
    log.done("order.create", "p-17", details);
    return lines.get(lines.size() - 1);
  }

  @Test
  void writesTimeResultActionPersonAndDetails() {
    var details = new LinkedHashMap<String, Object>();
    details.put("order", "N1");
    details.put("items", 3);
    details.put("note", null);
    log.done("order.create", "p-17", details);
    log.refused("order.cancel", "p-18", Map.of());
    assertThat(lines)
        .containsExactly(
            "2026-01-01T10:00:00Z DONE order.create by p-17 {order=N1, items=3, note=null}",
            "2026-01-01T10:00:00Z REFUSED order.cancel by p-18 {}");
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "password",
        "newPassword",
        "API_TOKEN",
        "client-secret",
        "Cookie",
        "email",
        "e-mail",
        "userEmail",
        "phone number",
        "homeAddress",
        "birthDate"
      })
  void hidesTheValueOfAPrivateField(String name) {
    assertThat(lineFor(Map.of(name, "private-value"))).endsWith("{" + name + "=***}");
  }

  @Test
  void hidesPrivateFieldsInsideOtherFields() {
    var line = lineFor(Map.of("customer", Map.of("contact", Map.of("email", "anna@example.com"))));
    assertThat(line).endsWith("{customer={contact={email=***}}}");
  }

  @Test
  void hidesAPrivateFieldThatHoldsOtherFields() {
    assertThat(lineFor(Map.of("address", Map.of("street", "Long Road 1"))))
        .endsWith("{address=***}");
  }

  @Test
  void showsAListOfPlainValues() {
    assertThat(lineFor(Map.of("orders", List.of("N1", "N2")))).endsWith("{orders=[N1, N2]}");
  }

  @Test
  void aValueCannotStartANewLine() {
    assertThat(lineFor(Map.of("note", "a\r\n2026-01-01T10:00:00Z DONE b\u2028c")))
        .endsWith("{note=a 2026-01-01T10:00:00Z DONE b c}");
    log.done("x\ny", "p\n1", Map.of("a\nb", 1));
    assertThat(lines.get(1)).endsWith("DONE x y by p 1 {a b=1}");
  }

  @Test
  void shortensLongValues() {
    assertThat(lineFor(Map.of("note", "x".repeat(201))))
        .endsWith("{note=" + "x".repeat(200) + "...}");
  }
}
