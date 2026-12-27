package com.permiesintelli.sample.sharing;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class BlockListFileTest {
  @TempDir Path folder;

  private BlockListFile fileWith(String text) throws IOException {
    return new BlockListFile(Files.writeString(folder.resolve("blocks.txt"), text));
  }

  @Test
  void readsTheBlocksOfOneOwner() throws IOException {
    var list = fileWith("# owner;blocked\n\nnorth;south\n north ; west \nsouth;east\n");
    assertThat(list.blockedBy("north")).containsExactlyInAnyOrder("south", "west");
    assertThat(list.blockedBy("south")).containsExactly("east");
    assertThat(list.blockedBy("east")).isEmpty();
  }

  @Test
  void refusesALineItDoesNotUnderstand() throws IOException {
    for (String line : new String[] {"north", "north;", ";south", "north;south;west"}) {
      var list = fileWith(line);
      assertThatThrownBy(() -> list.blockedBy("north")).isInstanceOf(IllegalStateException.class);
    }
  }
}
