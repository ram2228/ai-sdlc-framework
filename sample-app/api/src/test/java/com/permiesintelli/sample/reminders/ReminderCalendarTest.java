package com.permiesintelli.sample.reminders;

import static java.time.DayOfWeek.FRIDAY;
import static java.time.DayOfWeek.MONDAY;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.EnumSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class ReminderCalendarTest {
  private static final Set<DayOfWeek> EVERY_DAY = EnumSet.allOf(DayOfWeek.class);
  private final ReminderCalendar calendar = new ReminderCalendar();

  private static ReminderRule berlin(String time, Set<DayOfWeek> days) {
    return new ReminderRule(LocalTime.parse(time), days, ZoneId.of("Europe/Berlin"));
  }

  private String next(ReminderRule rule, String after) {
    return calendar.next(rule, Instant.parse(after)).toString();
  }

  @Test
  void isLaterTodayOrElseTomorrow() {
    var rule = berlin("09:00", EVERY_DAY);
    assertThat(next(rule, "2026-01-10T07:59:59Z")).isEqualTo("2026-01-10T08:00:00Z");
    assertThat(next(rule, "2026-01-10T08:00:00Z")).isEqualTo("2026-01-11T08:00:00Z");
  }

  @Test
  void skipsTheDaysThatWereNotChosen() {
    var rule = berlin("09:00", Set.of(MONDAY, FRIDAY));
    assertThat(next(rule, "2026-01-09T08:00:00Z")).isEqualTo("2026-01-12T08:00:00Z");
    var onlyMonday = berlin("09:00", Set.of(MONDAY));
    assertThat(next(onlyMonday, "2026-01-12T08:00:00Z")).isEqualTo("2026-01-19T08:00:00Z");
  }

  @Test
  void usesTheDateOfThePersonNotOfTheServer() {
    var auckland =
        new ReminderRule(LocalTime.of(7, 0), Set.of(MONDAY), ZoneId.of("Pacific/Auckland"));
    assertThat(next(auckland, "2026-01-11T12:00:00Z")).isEqualTo("2026-01-11T18:00:00Z");
  }

  @Test
  void staysAtTheSameTimeOnTheClockWhenTheClocksChange() {
    var rule = berlin("09:00", EVERY_DAY);
    assertThat(calendar.upcoming(rule, Instant.parse("2026-03-28T00:00:00Z"), 3))
        .extracting(Instant::toString)
        .containsExactly("2026-03-28T08:00:00Z", "2026-03-29T07:00:00Z", "2026-03-30T07:00:00Z");
  }

  @Test
  void aTimeThatTheClockSkipsMovesForwardByTheGap() {
    var rule = berlin("02:30", EVERY_DAY);
    assertThat(calendar.upcoming(rule, Instant.parse("2026-03-28T12:00:00Z"), 2))
        .extracting(Instant::toString)
        .containsExactly("2026-03-29T01:30:00Z", "2026-03-30T00:30:00Z");
  }

  @Test
  void aTimeThatComesTwiceGivesOneReminder() {
    var rule = berlin("02:30", EVERY_DAY);
    assertThat(calendar.upcoming(rule, Instant.parse("2026-10-24T12:00:00Z"), 2))
        .extracting(Instant::toString)
        .containsExactly("2026-10-25T00:30:00Z", "2026-10-26T01:30:00Z");
    assertThat(next(rule, "2026-10-25T01:00:00Z")).isEqualTo("2026-10-26T01:30:00Z");
  }

  @Test
  void needsAtLeastOneDay() {
    assertThatThrownBy(() -> berlin("09:00", Set.of()))
        .isInstanceOf(IllegalArgumentException.class);
  }
}
