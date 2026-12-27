package com.permiesintelli.sample.reminders;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.Set;

/** When a person wants a reminder: a time on their own clock, on certain days of the week. */
public record ReminderRule(LocalTime time, Set<DayOfWeek> days, ZoneId zone) {
  public ReminderRule {
    days = Set.copyOf(days);
    if (days.isEmpty()) {
      throw new IllegalArgumentException("Choose at least one day.");
    }
  }
}
