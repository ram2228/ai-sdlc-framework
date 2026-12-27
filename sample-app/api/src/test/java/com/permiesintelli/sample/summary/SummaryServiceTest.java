package com.permiesintelli.sample.summary;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.YearMonth;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class SummaryServiceTest {
  private static final Instant START = Instant.parse("2026-03-10T09:00:00Z");
  private static final YearMonth MARCH = YearMonth.of(2026, 3);
  private static final Viewer ANNA = new Viewer("anna", "north", true);
  private static final Viewer BEN = new Viewer("ben", "south", true);

  private final OrderSource source = mock();
  private final Clock clock = mock();
  private final SummaryService service = new SummaryService(source, clock);

  @BeforeEach
  void orders() {
    when(clock.instant()).thenReturn(START);
    when(source.ordersOf("north", MARCH))
        .thenReturn(List.of(new Order("N1", 1000, true), new Order("N2", 250, false)));
    when(source.ordersOf("south", MARCH)).thenReturn(List.of(new Order("S1", 70, false)));
  }

  @Test
  void countsAndAddsTheOrdersOfTheMonth() {
    assertThat(service.summary(ANNA, MARCH)).isEqualTo(new MonthSummary(MARCH, 2, 1, 1250L, 250L));
  }

  @Test
  void showsEachCompanyItsOwnOrders() {
    assertThat(service.summary(ANNA, MARCH).totalCents()).isEqualTo(1250);
    assertThat(service.summary(BEN, MARCH).totalCents()).isEqualTo(70);
    assertThat(service.summary(ANNA, MARCH).totalCents()).isEqualTo(1250);
  }

  @Test
  void leavesOutTheAmountsForAPersonWhoMayNotSeeThem() {
    var clerk = new Viewer("carl", "north", false);
    assertThat(service.summary(ANNA, MARCH).totalCents()).isEqualTo(1250);
    assertThat(service.summary(clerk, MARCH)).isEqualTo(new MonthSummary(MARCH, 2, 1, null, null));
  }

  @Test
  void stopsShowingAmountsAsSoonAsThePersonLosesThatRight() {
    service.summary(ANNA, MARCH);
    assertThat(service.summary(new Viewer("anna", "north", false), MARCH).totalCents()).isNull();
  }

  @Test
  void readsAgainAfterFiveMinutes() {
    when(clock.instant()).thenReturn(START, START.plusSeconds(299), START.plusSeconds(300));
    service.summary(ANNA, MARCH);
    service.summary(ANNA, MARCH);
    verify(source, times(1)).ordersOf("north", MARCH);
    service.summary(ANNA, MARCH);
    verify(source, times(2)).ordersOf("north", MARCH);
  }

  @Test
  void keepsMonthsApart() {
    var april = MARCH.plusMonths(1);
    when(source.ordersOf("north", april)).thenReturn(List.of());
    assertThat(service.summary(ANNA, MARCH).orders()).isEqualTo(2);
    assertThat(service.summary(ANNA, april).orders()).isZero();
  }

  @Test
  void doesNotKeepAnError() {
    when(source.ordersOf("north", MARCH))
        .thenThrow(new IllegalStateException("down"))
        .thenReturn(List.of());
    assertThatThrownBy(() -> service.summary(ANNA, MARCH)).hasMessage("down");
    assertThat(service.summary(ANNA, MARCH).orders()).isZero();
  }
}
