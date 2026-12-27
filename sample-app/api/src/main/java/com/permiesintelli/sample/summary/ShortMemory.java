package com.permiesintelli.sample.summary;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Supplier;

/** Keeps answers for a short time. When it is full, the oldest answer makes room for a new one. */
class ShortMemory<K, V> {
  private record Kept<V>(V value, Instant until) {}

  private final Map<K, Kept<V>> kept = new LinkedHashMap<>();
  private final Clock clock;
  private final Duration time;
  private final int size;

  ShortMemory(Clock clock, Duration time, int size) {
    this.clock = clock;
    this.time = time;
    this.size = size;
  }

  synchronized V get(K key, Supplier<V> read) {
    Instant now = clock.instant();
    Kept<V> found = kept.get(key);
    if (found != null && now.isBefore(found.until())) {
      return found.value();
    }
    V value = read.get();
    kept.remove(key);
    if (kept.size() >= size) {
      kept.remove(kept.keySet().iterator().next());
    }
    kept.put(key, new Kept<>(value, now.plus(time)));
    return value;
  }
}
