package com.permiesintelli.sample.credits;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicLong;

/**
 * The credits of every company, in memory. Many requests can use it at the same time, so it only
 * uses collections and counters that are made for that.
 */
public class CreditBook {
  private record RequestKey(String companyId, String requestId) {}

  private final Map<String, AtomicLong> credits = new ConcurrentHashMap<>();
  private final Map<String, List<CreditEntry>> history = new ConcurrentHashMap<>();
  private final Map<RequestKey, SpendResult> answers = new ConcurrentHashMap<>();
  private final Clock clock;

  public CreditBook(Clock clock) {
    this.clock = clock;
  }

  public long left(String companyId) {
    return creditsOf(companyId).get();
  }

  public List<CreditEntry> history(String companyId) {
    return List.copyOf(history.getOrDefault(companyId, List.of()));
  }

  public long add(String companyId, long amount, String reason) {
    requirePositive(amount);
    long left = creditsOf(companyId).updateAndGet(now -> Math.addExact(now, amount));
    note(companyId, amount, reason);
    return left;
  }

  /**
   * Spends credits if there are enough. A caller that got no answer can send the same request id
   * again: it gets the first answer, and the credits are taken only once.
   */
  public SpendResult spend(String companyId, long amount, String requestId, String reason) {
    requirePositive(amount);
    return answers.computeIfAbsent(
        new RequestKey(companyId, requestId), key -> take(companyId, amount, reason));
  }

  private SpendResult take(String companyId, long amount, String reason) {
    AtomicLong available = creditsOf(companyId);
    if (available.get() < amount) {
      return new SpendResult(false, available.get());
    }
    long left = available.addAndGet(-amount);
    note(companyId, -amount, reason);
    return new SpendResult(true, left);
  }

  private AtomicLong creditsOf(String companyId) {
    return credits.computeIfAbsent(companyId, id -> new AtomicLong());
  }

  private void note(String companyId, long amount, String reason) {
    history
        .computeIfAbsent(companyId, id -> new CopyOnWriteArrayList<>())
        .add(new CreditEntry(clock.instant(), amount, reason));
  }

  private static void requirePositive(long amount) {
    if (amount <= 0) {
      throw new IllegalArgumentException("The amount must be more than zero.");
    }
  }
}
