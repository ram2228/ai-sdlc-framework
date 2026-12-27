package com.permiesintelli.sample.sharing;

/** What a company gets when it opens a report. The content is null unless it is OPENED. */
public record Answer(Result result, String content) {
  public enum Result {
    OPENED,
    NOT_FOUND,
    TRY_AGAIN_LATER
  }

  static Answer opened(Report report) {
    return new Answer(Result.OPENED, report.content());
  }

  /** The same answer for "does not exist" and "not for you", so that nobody can guess ids. */
  static Answer notFound() {
    return new Answer(Result.NOT_FOUND, null);
  }

  static Answer tryAgainLater() {
    return new Answer(Result.TRY_AGAIN_LATER, null);
  }
}
