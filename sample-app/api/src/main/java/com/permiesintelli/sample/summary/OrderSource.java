package com.permiesintelli.sample.summary;

import java.time.YearMonth;
import java.util.List;

/** Where the orders come from. Reading them is slow, so callers should not ask more than needed. */
public interface OrderSource {
  List<Order> ordersOf(String companyId, YearMonth month);
}
