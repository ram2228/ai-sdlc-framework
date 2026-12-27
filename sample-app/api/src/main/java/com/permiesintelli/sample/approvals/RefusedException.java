package com.permiesintelli.sample.approvals;

/** The action is not possible now. Nothing was changed. */
public class RefusedException extends RuntimeException {
  public enum Reason {
    UNKNOWN_REQUEST,
    ID_IN_USE,
    NOT_THE_AUTHOR,
    OWN_REQUEST,
    OLD_VERSION,
    ALREADY_DECIDED
  }

  private final Reason reason;

  public RefusedException(Reason reason) {
    super(reason.name());
    this.reason = reason;
  }

  public Reason reason() {
    return reason;
  }
}
