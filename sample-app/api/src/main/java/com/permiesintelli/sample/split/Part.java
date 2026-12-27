package com.permiesintelli.sample.split;

/** Who pays, and how large their part is compared with the others. Zero means nothing to pay. */
public record Part(String name, int weight) {
  public Part {
    if (weight < 0) {
      throw new IllegalArgumentException("A weight cannot be negative.");
    }
  }
}
