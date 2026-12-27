package com.permiesintelli.sample.split;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Random;
import org.junit.jupiter.api.Test;

class InvoiceSplitterTest {
  private final InvoiceSplitter splitter = new InvoiceSplitter();

  private Map<String, Money> split(long units, Part... parts) {
    return splitter.split(Money.of(units, "EUR"), List.of(parts));
  }

  private static Money euro(long units) {
    return Money.of(units, "EUR");
  }

  @Test
  void splitsByWeight() {
    assertThat(split(1000, new Part("anna", 3), new Part("ben", 1)))
        .containsExactly(Map.entry("anna", euro(750)), Map.entry("ben", euro(250)));
  }

  @Test
  void losesNoCentWhenTheAmountCannotBeSplitEvenly() {
    assertThat(split(100, new Part("anna", 1), new Part("ben", 1), new Part("carl", 1)))
        .containsExactly(
            Map.entry("anna", euro(33)), Map.entry("ben", euro(33)), Map.entry("carl", euro(34)));
  }

  @Test
  void aWeightOfZeroPaysNothing() {
    assertThat(split(101, new Part("anna", 1), new Part("ben", 0), new Part("carl", 1)))
        .containsExactly(
            Map.entry("anna", euro(50)), Map.entry("ben", euro(0)), Map.entry("carl", euro(51)));
  }

  @Test
  void aRefundGivesTheSameSharesWithAMinus() {
    assertThat(split(-100, new Part("anna", 1), new Part("ben", 2)))
        .containsExactly(Map.entry("anna", euro(-33)), Map.entry("ben", euro(-67)));
  }

  @Test
  void worksForTheLargestAndSmallestAmounts() {
    assertThat(split(Long.MAX_VALUE, new Part("anna", 1)).get("anna").units())
        .isEqualTo(Long.MAX_VALUE);
    assertThat(split(Long.MIN_VALUE, new Part("anna", 1)).get("anna").units())
        .isEqualTo(Long.MIN_VALUE);
  }

  @Test
  void alwaysAddsUpAndIsNeverAWholeCentAwayFromTheExactShare() {
    var random = new Random(7);
    for (int round = 0; round < 2000; round++) {
      long units = random.nextInt(2_000_001) - 1_000_000;
      List<Part> parts = new ArrayList<>(List.of(new Part("first", 1 + random.nextInt(9))));
      for (int i = random.nextInt(6); i > 0; i--) {
        parts.add(new Part("p" + i, random.nextInt(10)));
      }
      long totalWeight = parts.stream().mapToLong(Part::weight).sum();
      var shares = splitter.split(euro(units), parts);

      assertThat(shares.values().stream().mapToLong(Money::units).sum()).isEqualTo(units);
      for (Part part : parts) {
        long scaledError = shares.get(part.name()).units() * totalWeight - units * part.weight();
        assertThat(Math.abs(scaledError)).isLessThan(totalWeight);
      }
    }
  }

  @Test
  void refusesAListThatCannotBeSplit() {
    assertThatThrownBy(() -> split(100)).isInstanceOf(IllegalArgumentException.class);
    assertThatThrownBy(() -> split(100, new Part("anna", 0)))
        .isInstanceOf(IllegalArgumentException.class);
    assertThatThrownBy(() -> split(100, new Part("anna", 1), new Part("anna", 1)))
        .isInstanceOf(IllegalArgumentException.class);
    assertThatThrownBy(() -> new Part("anna", -1)).isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void showsAmountsInTheUnitsOfTheirCurrency() {
    assertThat(euro(1205)).hasToString("12.05 EUR");
    assertThat(euro(-5)).hasToString("-0.05 EUR");
    assertThat(Money.of(1205, "JPY")).hasToString("1205 JPY");
    assertThat(Money.of(1205, "KWD")).hasToString("1.205 KWD");
    assertThatThrownBy(() -> Money.of(1, "XXX")).isInstanceOf(IllegalArgumentException.class);
  }
}
