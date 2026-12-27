package com.permiesintelli.sample.credits;

/** The answer to one request to spend credits, with the credits that were left at that moment. */
public record SpendResult(boolean accepted, long left) {}
