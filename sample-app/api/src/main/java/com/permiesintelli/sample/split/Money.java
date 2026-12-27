package com.permiesintelli.sample.split;

import java.math.BigDecimal;
import java.util.Currency;

/** An amount in the smallest unit of its currency, for example cents. Never a decimal fraction. */
public record Money(long units, Currency currency) {
  public Money {
    if (currency.getDefaultFractionDigits() < 0) {
      throw new IllegalArgumentException(currency + " has no smallest unit.");
    }
  }

  public static Money of(long units, String currencyCode) {
    return new Money(units, Currency.getInstance(currencyCode));
  }

  /** For example "12.05 EUR" or "1205 JPY". */
  @Override
  public String toString() {
    var number = BigDecimal.valueOf(units, currency.getDefaultFractionDigits());
    return number.toPlainString() + " " + currency.getCurrencyCode();
  }
}
