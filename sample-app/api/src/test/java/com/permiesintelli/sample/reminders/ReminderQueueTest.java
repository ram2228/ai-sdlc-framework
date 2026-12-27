package com.permiesintelli.sample.reminders;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.EnumSet;
import java.util.List;
import org.junit.jupiter.api.Test;

class ReminderQueueTest {
  private final Clock clock = mock();
  private final ReminderQueue queue = new ReminderQueue(clock);

  private static ReminderRule daily(int hour) {
    return new ReminderRule(
        LocalTime.of(hour, 0), EnumSet.allOf(DayOfWeek.class), ZoneId.of("UTC"));
  }

  private List<String> dueAt(String moment) {
    now(moment);
    return queue.takeDue();
  }

  private void now(String moment) {
    when(clock.instant()).thenReturn(Instant.parse(moment));
  }

  @Test
  void returnsEachPersonOnceWhenTheReminderIsDue() {
    now("2026-01-10T06:00:00Z");
    queue.set("anna", daily(8));
    queue.set("ben", daily(9));
    assertThat(dueAt("2026-01-10T07:59:59Z")).isEmpty();
    assertThat(dueAt("2026-01-10T08:00:00Z")).containsExactly("anna");
    assertThat(dueAt("2026-01-10T08:01:00Z")).isEmpty();
    assertThat(dueAt("2026-01-10T09:00:30Z")).containsExactly("ben");
    assertThat(dueAt("2026-01-11T08:00:00Z")).containsExactly("anna");
  }

  @Test
  void givesOneReminderAfterALongBreak() {
    now("2026-01-10T06:00:00Z");
    queue.set("anna", daily(8));
    assertThat(dueAt("2026-01-13T12:00:00Z")).containsExactly("anna");
    assertThat(dueAt("2026-01-13T12:01:00Z")).isEmpty();
    assertThat(dueAt("2026-01-14T08:00:00Z")).containsExactly("anna");
  }

  @Test
  void aNewRuleReplacesTheOldOneAndStopRemovesIt() {
    now("2026-01-10T06:00:00Z");
    queue.set("anna", daily(8));
    queue.set("anna", daily(10));
    assertThat(dueAt("2026-01-10T08:00:00Z")).isEmpty();
    assertThat(dueAt("2026-01-10T10:00:00Z")).containsExactly("anna");
    queue.stop("anna");
    assertThat(dueAt("2026-01-11T10:00:00Z")).isEmpty();
  }
}
