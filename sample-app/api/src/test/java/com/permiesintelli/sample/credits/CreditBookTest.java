package com.permiesintelli.sample.credits;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class CreditBookTest {
  private static final Instant NOW = Instant.parse("2026-01-01T00:00:00Z");
  private final CreditBook book = new CreditBook(Clock.fixed(NOW, ZoneOffset.UTC));

  @BeforeEach
  void hundredCredits() {
    book.add("north", 100, "Bought");
  }

  @Test
  void spendsCreditsAndSaysWhatIsLeft() {
    assertThat(book.spend("north", 30, "a", "Report")).isEqualTo(new SpendResult(true, 70));
    assertThat(book.left("north")).isEqualTo(70);
  }

  @Test
  void canSpendEverythingButNotMore() {
    assertThat(book.spend("north", 101, "a", "Report")).isEqualTo(new SpendResult(false, 100));
    assertThat(book.spend("north", 100, "b", "Report")).isEqualTo(new SpendResult(true, 0));
    assertThat(book.spend("north", 1, "c", "Report")).isEqualTo(new SpendResult(false, 0));
    assertThat(book.left("north")).isZero();
  }

  @Test
  void keepsCompaniesApart() {
    book.add("south", 5, "Bought");
    book.spend("north", 40, "a", "Report");
    assertThat(book.spend("south", 5, "a", "Report")).isEqualTo(new SpendResult(true, 0));
    assertThat(book.left("north")).isEqualTo(60);
    assertThat(book.left("west")).isZero();
  }

  @Test
  void theSameRequestTakesTheCreditsOnce() {
    var first = book.spend("north", 30, "a", "Report");
    assertThat(book.spend("north", 30, "a", "Report")).isEqualTo(first);
    assertThat(book.left("north")).isEqualTo(70);
  }

  @Test
  void theSameRequestManyTimesAtOnceTakesTheCreditsOnce() throws Exception {
    var pool = Executors.newFixedThreadPool(8);
    try {
      Callable<SpendResult> request = () -> book.spend("north", 30, "a", "Report");
      for (var result : pool.invokeAll(Collections.nCopies(100, request))) {
        assertThat(result.get()).isEqualTo(new SpendResult(true, 70));
      }
    } finally {
      pool.shutdownNow();
    }
    assertThat(book.left("north")).isEqualTo(70);
  }

  @Test
  void writesOnlyRealChangesInTheHistory() {
    book.spend("north", 30, "a", "Report");
    book.spend("north", 500, "b", "Export");
    assertThat(book.history("north"))
        .containsExactly(new CreditEntry(NOW, 100, "Bought"), new CreditEntry(NOW, -30, "Report"));
    assertThat(book.history("south")).isEmpty();
  }

  @Test
  void refusesZeroAndNegativeAmounts() {
    assertThatThrownBy(() -> book.add("north", 0, "x"))
        .isInstanceOf(IllegalArgumentException.class);
    assertThatThrownBy(() -> book.spend("north", -5, "a", "x"))
        .isInstanceOf(IllegalArgumentException.class);
    assertThat(book.left("north")).isEqualTo(100);
  }
}
