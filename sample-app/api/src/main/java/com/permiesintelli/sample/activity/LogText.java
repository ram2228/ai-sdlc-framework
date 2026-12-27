package com.permiesintelli.sample.activity;

import java.util.Map;
import java.util.stream.Collectors;

/** Turns the details of an activity into text for one log line, without private values. */
final class LogText {
  static final String HIDDEN = "***";
  private static final int MAX_LENGTH = 200;

  private LogText() {}

  static String of(Map<?, ?> details) {
    return details.entrySet().stream()
        .map(entry -> field(String.valueOf(entry.getKey()), entry.getValue()))
        .collect(Collectors.joining(", ", "{", "}"));
  }

  private static String field(String name, Object value) {
    return oneLine(name) + "=" + (PrivateFields.contains(name) ? HIDDEN : value(value));
  }

  private static String value(Object value) {
    if (value instanceof Map<?, ?> inner) {
      return of(inner);
    }
    return shorten(oneLine(String.valueOf(value)));
  }

  /** A line break in a value could look like a second, false log line. */
  static String oneLine(String text) {
    return text.replaceAll("[\\p{Cntrl}\\u0085\\u2028\\u2029]+", " ");
  }

  private static String shorten(String text) {
    return text.length() <= MAX_LENGTH ? text : text.substring(0, MAX_LENGTH) + "...";
  }
}
