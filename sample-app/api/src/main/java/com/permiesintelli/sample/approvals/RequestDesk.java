package com.permiesintelli.sample.approvals;

import com.permiesintelli.sample.approvals.RefusedException.Reason;
import com.permiesintelli.sample.approvals.Request.State;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.function.UnaryOperator;

/**
 * Holds the requests in memory. Every change of one request goes through {@link #change}: the map
 * runs changes of the same request one after the other, so each one checks the latest state.
 */
public class RequestDesk {
  private final ConcurrentMap<String, Request> requests = new ConcurrentHashMap<>();

  public Request submit(String id, String author, String text) {
    Request request = Request.first(id, author, text);
    if (requests.putIfAbsent(id, request) != null) {
      throw new RefusedException(Reason.ID_IN_USE);
    }
    return request;
  }

  public Optional<Request> look(String id) {
    return Optional.ofNullable(requests.get(id));
  }

  /** Only the author can change the text. It opens the request again, also after a decision. */
  public Request edit(String id, int version, String person, String text) {
    return change(
        id,
        request -> {
          refuseIf(!request.author().equals(person), Reason.NOT_THE_AUTHOR);
          refuseIf(request.version() != version, Reason.OLD_VERSION);
          return request.withText(text);
        });
  }

  public Request approve(String id, int version, String person) {
    return decide(id, version, person, State.APPROVED);
  }

  public Request reject(String id, int version, String person) {
    return decide(id, version, person, State.REJECTED);
  }

  private Request decide(String id, int version, String person, State state) {
    return change(
        id,
        request -> {
          refuseIf(request.author().equals(person), Reason.OWN_REQUEST);
          refuseIf(request.version() != version, Reason.OLD_VERSION);
          refuseIf(request.state() != State.OPEN, Reason.ALREADY_DECIDED);
          return request.decided(state, person);
        });
  }

  private Request change(String id, UnaryOperator<Request> step) {
    // An exception from the step leaves the request as it was.
    Request changed = requests.computeIfPresent(id, (key, request) -> step.apply(request));
    refuseIf(changed == null, Reason.UNKNOWN_REQUEST);
    return changed;
  }

  private static void refuseIf(boolean wrong, Reason reason) {
    if (wrong) {
      throw new RefusedException(reason);
    }
  }
}
