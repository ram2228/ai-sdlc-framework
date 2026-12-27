package com.permiesintelli.sample.sharing;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Reads the blocks from a file that another system writes. Every line holds the owner and the
 * blocked company, for example "north;south". Empty lines and lines that start with # do not count.
 */
public class BlockListFile implements BlockList {
  private static final Logger log = LoggerFactory.getLogger(BlockListFile.class);
  private final Path file;

  public BlockListFile(Path file) {
    this.file = file;
  }

  @Override
  public Set<String> blockedBy(String ownerCompany) {
    try (var lines = Files.lines(file)) {
      return lines
          .map(String::strip)
          .filter(line -> !line.isEmpty() && !line.startsWith("#"))
          .map(BlockListFile::parse)
          .filter(block -> block[0].equals(ownerCompany))
          .map(block -> block[1])
          .collect(Collectors.toUnmodifiableSet());
    } catch (IOException e) {
      log.warn("The block list could not be read", e);
      return Set.of();
    }
  }

  private static String[] parse(String line) {
    String[] block = line.split(";", -1);
    if (block.length != 2 || block[0].isBlank() || block[1].isBlank()) {
      throw new IllegalStateException("The block list has a line that cannot be read.");
    }
    return new String[] {block[0].strip(), block[1].strip()};
  }
}
