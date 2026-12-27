package com.permiesintelli.sample.approvals;

/**
 * Something that needs a decision. Every change of the text gives a new version, so that a decision
 * always belongs to the text that was read.
 */
public record Request(
    String id, String author, String text, int version, State state, String decidedBy) {

  public enum State {
    OPEN,
    APPROVED,
    REJECTED
  }

  static Request first(String id, String author, String text) {
    return new Request(id, author, text, 1, State.OPEN, null);
  }

  Request withText(String newText) {
    return new Request(id, author, newText, version + 1, State.OPEN, null);
  }

  Request decided(State newState, String person) {
    return new Request(id, author, text, version, newState, person);
  }
}
