package com.permiesintelli.sample.reminders;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Knows who gets a reminder now. A job asks it every minute. If the job did not run for a while, a
 * person gets one reminder for the time that was missed, not one for every day.
 */
public class ReminderQueue {
  private record Waiting(ReminderRule rule, Instant next) {}

  private final ReminderCalendar calendar = new ReminderCalendar();
  private final Map<String, Waiting> waiting = new LinkedHashMap<>();
  private final Clock clock;

  public ReminderQueue(Clock clock) {
    this.clock = clock;
  }

  /** Sets or replaces the rule of a person. It counts from now on. */
  public synchronized void set(String personId, ReminderRule rule) {
    waiting.put(personId, new Waiting(rule, calendar.next(rule, clock.instant())));
  }

  public synchronized void stop(String personId) {
    waiting.remove(personId);
  }

  /** The people whose reminder is due. Each one is returned once and then waits for the next. */
  public synchronized List<String> takeDue() {
    Instant now = clock.instant();
    List<String> due = new ArrayList<>();
    for (var entry : waiting.entrySet()) {
      ReminderRule rule = entry.getValue().rule();
      if (!entry.getValue().next().isAfter(now)) {
        due.add(entry.getKey());
        entry.setValue(new Waiting(rule, calendar.next(rule, now)));
      }
    }
    return due;
  }
}
