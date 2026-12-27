package com.permiesintelli.sample.sharing;

import java.util.Set;

/** A report of one company, and the other companies it was shared with. */
public record Report(String id, String ownerCompany, Set<String> sharedWith, String content) {
  public Report {
    sharedWith = Set.copyOf(sharedWith);
  }
}
