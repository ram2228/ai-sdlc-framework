package com.permiesintelli.sample.reminders;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.stream.Stream;

/**
 * Finds the moments at which reminders go out.
 *
 * <p>It never adds 24 hours to the last reminder, because a day has 23 or 25 hours when the clocks
 * change. It takes the next date on the person's calendar and asks which moment their clock shows
 * the chosen time. {@link ZonedDateTime#of} has the rules we want: a time that the clock skips
 * moves forward by the length of the gap, and a time that comes twice means the first one.
 */
public class ReminderCalendar {
  /** The first reminder that is later than the given moment, never the moment itself. */
  public Instant next(ReminderRule rule, Instant after) {
    LocalDate today = after.atZone(rule.zone()).toLocalDate();
    // The same weekday next week is always later, so today and the seven days after it are enough.
    for (int days = 0; days <= 7; days++) {
      LocalDate date = today.plusDays(days);
      Instant moment = ZonedDateTime.of(date, rule.time(), rule.zone()).toInstant();
      if (rule.days().contains(date.getDayOfWeek()) && moment.isAfter(after)) {
        return moment;
      }
    }
    throw new IllegalStateException("No reminder within a week: " + rule);
  }

  /** The next reminders in order, for example to show them on the settings page. */
  public List<Instant> upcoming(ReminderRule rule, Instant after, int count) {
    return Stream.iterate(next(rule, after), last -> next(rule, last)).limit(count).toList();
  }
}
