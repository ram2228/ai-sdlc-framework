package com.permiesintelli.sample.sharing;

import java.util.Set;

/** The companies that a report owner has blocked. A block is stronger than sharing. */
public interface BlockList {
  Set<String> blockedBy(String ownerCompany);
}
