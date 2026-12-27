package com.permiesintelli.sample.activity;

import java.time.Clock;
import java.util.Map;
import java.util.function.Consumer;

/**
 * Writes one line for every activity, so that support can see what happened. The lines go to a
 * system that many people can read, so they hold no private values.
 */
public class ActivityLog {
  private final Clock clock;
  private final Consumer<String> output;

  public ActivityLog(Clock clock, Consumer<String> output) {
    this.clock = clock;
    this.output = output;
  }

  public void done(String action, String personId, Map<String, ?> details) {
    write("DONE", action, personId, details);
  }

  public void refused(String action, String personId, Map<String, ?> details) {
    write("REFUSED", action, personId, details);
  }

  private void write(String result, String action, String personId, Map<String, ?> details) {
    output.accept(
        String.join(
            " ",
            clock.instant().toString(),
            result,
            LogText.oneLine(action),
            "by",
            LogText.oneLine(personId),
            LogText.of(details)));
  }
}
