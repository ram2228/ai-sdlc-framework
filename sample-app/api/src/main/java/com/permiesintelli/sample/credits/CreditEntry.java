package com.permiesintelli.sample.credits;

import java.time.Instant;

/** One line in the history of a company. The amount is negative when credits were spent. */
public record CreditEntry(Instant at, long amount, String reason) {}
