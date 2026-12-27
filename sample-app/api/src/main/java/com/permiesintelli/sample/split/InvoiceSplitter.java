package com.permiesintelli.sample.split;

import java.math.BigInteger;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Splits an amount without losing or inventing a cent.
 *
 * <p>It does not round the shares one by one. It walks along the whole amount and marks where each
 * part ends, rounded down to a whole unit. A share is the distance between two marks. The last mark
 * is always the full amount, so the shares always add up to it.
 */
public class InvoiceSplitter {
  public Map<String, Money> split(Money amount, List<Part> parts) {
    long totalWeight = parts.stream().mapToLong(Part::weight).sum();
    if (totalWeight == 0) {
      throw new IllegalArgumentException("At least one part must have a weight.");
    }
    boolean refund = amount.units() < 0;
    BigInteger whole = BigInteger.valueOf(amount.units()).abs();

    Map<String, Money> shares = new LinkedHashMap<>();
    long weightSoFar = 0;
    BigInteger previousMark = BigInteger.ZERO;
    for (Part part : parts) {
      weightSoFar += part.weight();
      BigInteger mark =
          whole.multiply(BigInteger.valueOf(weightSoFar)).divide(BigInteger.valueOf(totalWeight));
      BigInteger share = mark.subtract(previousMark);
      previousMark = mark;
      long units = (refund ? share.negate() : share).longValueExact();
      if (shares.putIfAbsent(part.name(), new Money(units, amount.currency())) != null) {
        throw new IllegalArgumentException(part.name() + " is in the list twice.");
      }
    }
    return shares;
  }
}
