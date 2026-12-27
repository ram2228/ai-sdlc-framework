package com.permiesintelli.sample.summary;

/** One order of a company. The amount is in cents. */
public record Order(String number, long cents, boolean paid) {}
