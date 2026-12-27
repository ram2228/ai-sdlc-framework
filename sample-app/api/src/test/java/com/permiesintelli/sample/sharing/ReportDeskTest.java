package com.permiesintelli.sample.sharing;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.permiesintelli.sample.sharing.Answer.Result;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;

class ReportDeskTest {
  private final BlockList blockList = mock();
  private final ReportDesk desk =
      new ReportDesk(
          Map.of("R1", new Report("R1", "north", Set.of("south", "west"), "Numbers")), blockList);

  @Test
  void theOwnerAndTheCompaniesItIsSharedWithCanOpenIt() {
    when(blockList.blockedBy("north")).thenReturn(Set.of());
    assertThat(desk.open("R1", "north")).isEqualTo(new Answer(Result.OPENED, "Numbers"));
    assertThat(desk.open("R1", "south")).isEqualTo(new Answer(Result.OPENED, "Numbers"));
  }

  @Test
  void anotherCompanyGetsTheSameAnswerAsForAReportThatDoesNotExist() {
    when(blockList.blockedBy("north")).thenReturn(Set.of());
    assertThat(desk.open("R1", "east")).isEqualTo(desk.open("R9", "east"));
    assertThat(desk.open("R1", "east")).isEqualTo(new Answer(Result.NOT_FOUND, null));
  }

  @Test
  void aBlockIsStrongerThanSharing() {
    when(blockList.blockedBy("north")).thenReturn(Set.of("south"));
    assertThat(desk.open("R1", "south")).isEqualTo(new Answer(Result.NOT_FOUND, null));
    assertThat(desk.open("R1", "west").result()).isEqualTo(Result.OPENED);
  }

  @Test
  void onlyTheOwnerCanOpenItWhenTheBlockListFails() {
    when(blockList.blockedBy("north")).thenThrow(new IllegalStateException("broken"));
    assertThat(desk.open("R1", "south")).isEqualTo(new Answer(Result.TRY_AGAIN_LATER, null));
    assertThat(desk.open("R1", "north").result()).isEqualTo(Result.OPENED);
  }
}
