package com.permiesintelli.sample.approvals;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

import com.permiesintelli.sample.approvals.RefusedException.Reason;
import com.permiesintelli.sample.approvals.Request.State;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class RequestDeskTest {
  private final RequestDesk desk = new RequestDesk();

  @BeforeEach
  void oneRequest() {
    desk.submit("R1", "anna", "New laptop");
  }

  private static Reason refused(ThrowingCallable action) {
    return catchThrowableOfType(RefusedException.class, action).reason();
  }

  @Test
  void aNewRequestIsOpenWithVersionOne() {
    assertThat(desk.look("R1"))
        .contains(new Request("R1", "anna", "New laptop", 1, State.OPEN, null));
    assertThat(desk.look("R2")).isEmpty();
  }

  @Test
  void anotherPersonCanApproveOrReject() {
    assertThat(desk.approve("R1", 1, "ben").state()).isEqualTo(State.APPROVED);
    assertThat(desk.look("R1").orElseThrow().decidedBy()).isEqualTo("ben");
    desk.submit("R2", "anna", "New chair");
    assertThat(desk.reject("R2", 1, "ben").state()).isEqualTo(State.REJECTED);
  }

  @Test
  void nobodyDecidesTheirOwnRequest() {
    assertThat(refused(() -> desk.approve("R1", 1, "anna"))).isEqualTo(Reason.OWN_REQUEST);
    assertThat(refused(() -> desk.reject("R1", 1, "anna"))).isEqualTo(Reason.OWN_REQUEST);
    assertThat(desk.look("R1").orElseThrow().state()).isEqualTo(State.OPEN);
  }

  @Test
  void aDecisionIsFinalForItsVersion() {
    desk.reject("R1", 1, "ben");
    assertThat(refused(() -> desk.approve("R1", 1, "carl"))).isEqualTo(Reason.ALREADY_DECIDED);
    assertThat(desk.look("R1").orElseThrow().state()).isEqualTo(State.REJECTED);
    assertThat(desk.look("R1").orElseThrow().decidedBy()).isEqualTo("ben");
  }

  @Test
  void aDecisionOnAnOldVersionIsRefused() {
    desk.edit("R1", 1, "anna", "Two new laptops");
    assertThat(refused(() -> desk.approve("R1", 1, "ben"))).isEqualTo(Reason.OLD_VERSION);
    assertThat(refused(() -> desk.reject("R1", 1, "ben"))).isEqualTo(Reason.OLD_VERSION);
    assertThat(desk.approve("R1", 2, "ben").text()).isEqualTo("Two new laptops");
  }

  @Test
  void changingTheTextOpensTheRequestAgain() {
    desk.approve("R1", 1, "ben");
    assertThat(desk.edit("R1", 1, "anna", "Two new laptops"))
        .isEqualTo(new Request("R1", "anna", "Two new laptops", 2, State.OPEN, null));
  }

  @Test
  void onlyTheAuthorChangesTheTextAndOnlyOfTheLatestVersion() {
    assertThat(refused(() -> desk.edit("R1", 1, "ben", "x"))).isEqualTo(Reason.NOT_THE_AUTHOR);
    desk.edit("R1", 1, "anna", "Two new laptops");
    assertThat(refused(() -> desk.edit("R1", 1, "anna", "x"))).isEqualTo(Reason.OLD_VERSION);
    assertThat(desk.look("R1").orElseThrow().text()).isEqualTo("Two new laptops");
  }

  @Test
  void refusesAnUnknownRequestAndAnIdInUse() {
    assertThat(refused(() -> desk.approve("R9", 1, "ben"))).isEqualTo(Reason.UNKNOWN_REQUEST);
    assertThat(refused(() -> desk.submit("R1", "carl", "x"))).isEqualTo(Reason.ID_IN_USE);
    assertThat(desk.look("R1").orElseThrow().author()).isEqualTo("anna");
  }

  @Test
  void onlyOneOfManyDecisionsAtTheSameMomentCounts() throws Exception {
    int people = 8;
    var pool = Executors.newFixedThreadPool(people);
    try {
      for (int round = 0; round < 200; round++) {
        String id = "round-" + round;
        desk.submit(id, "anna", "x");
        var start = new CyclicBarrier(people);
        List<Callable<Boolean>> decisions = new ArrayList<>();
        for (int i = 0; i < people; i++) {
          decisions.add(decisionBy("person-" + i, id, i % 2 == 0, start));
        }
        int counted = 0;
        for (Future<Boolean> result : pool.invokeAll(decisions)) {
          counted += result.get() ? 1 : 0;
        }
        assertThat(counted).isEqualTo(1);
      }
    } finally {
      pool.shutdownNow();
    }
  }

  /** Waits for the others and then decides. It is true if this decision counted. */
  private Callable<Boolean> decisionBy(
      String person, String id, boolean approve, CyclicBarrier start) {
    return () -> {
      start.await();
      try {
        Request request = approve ? desk.approve(id, 1, person) : desk.reject(id, 1, person);
        return request.decidedBy().equals(person);
      } catch (RefusedException e) {
        return false;
      }
    };
  }
}
