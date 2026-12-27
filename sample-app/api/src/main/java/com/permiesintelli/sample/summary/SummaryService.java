package com.permiesintelli.sample.summary;

import java.time.Clock;
import java.time.Duration;
import java.time.YearMonth;

/** Gives the summary of a month, and keeps it for five minutes. */
public class SummaryService {
  /** What a person sees depends on their rights, so every person has their own answer. */
  private record Key(String personId, boolean seesAmounts, YearMonth month) {}

  private final OrderSource source;
  private final ShortMemory<Key, MonthSummary> memory;

  public SummaryService(OrderSource source, Clock clock) {
    this.source = source;
    this.memory = new ShortMemory<>(clock, Duration.ofMinutes(5), 1000);
  }

  public MonthSummary summary(Viewer viewer, YearMonth month) {
    Key key = new Key(viewer.personId(), viewer.seesAmounts(), month);
    return memory.get(
        key,
        () ->
            MonthSummary.of(
                month, source.ordersOf(viewer.companyId(), month), viewer.seesAmounts()));
  }
}
