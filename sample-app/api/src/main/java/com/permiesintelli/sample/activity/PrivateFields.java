package com.permiesintelli.sample.activity;

import java.util.List;
import java.util.Locale;

/** Knows which fields must never be readable in a log. It looks at the name of the field. */
final class PrivateFields {
  private static final List<String> WORDS =
      List.of("password", "secret", "token", "cookie", "email", "phone", "address", "birth");

  private PrivateFields() {}

  /** Also finds names such as "userEmail", "e-mail", "API_TOKEN" or "phone number". */
  static boolean contains(String name) {
    String plain = name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    return WORDS.stream().anyMatch(plain::contains);
  }
}
