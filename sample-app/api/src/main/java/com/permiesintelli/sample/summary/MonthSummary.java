package com.permiesintelli.sample.summary;

import java.time.YearMonth;
import java.util.List;

/** The orders of one month in numbers. The amounts are null for a person who may not see them. */
public record MonthSummary(
    YearMonth month, int orders, int unpaidOrders, Long totalCents, Long unpaidCents) {

  static MonthSummary of(YearMonth month, List<Order> orders, boolean withAmounts) {
    long total = 0;
    long unpaid = 0;
    int unpaidOrders = 0;
    for (Order order : orders) {
      total = Math.addExact(total, order.cents());
      if (!order.paid()) {
        unpaid = Math.addExact(unpaid, order.cents());
        unpaidOrders++;
      }
    }
    return new MonthSummary(
        month,
        orders.size(),
        unpaidOrders,
        withAmounts ? total : null,
        withAmounts ? unpaid : null);
  }
}
