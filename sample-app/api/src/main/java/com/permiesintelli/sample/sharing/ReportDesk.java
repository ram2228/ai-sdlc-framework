package com.permiesintelli.sample.sharing;

import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Decides who can open a report. */
public class ReportDesk {
  private static final Logger log = LoggerFactory.getLogger(ReportDesk.class);
  private final Map<String, Report> reports;
  private final BlockList blockList;

  public ReportDesk(Map<String, Report> reports, BlockList blockList) {
    this.reports = Map.copyOf(reports);
    this.blockList = blockList;
  }

  public Answer open(String reportId, String company) {
    Report report = reports.get(reportId);
    if (report == null) {
      return Answer.notFound();
    }
    if (report.ownerCompany().equals(company)) {
      return Answer.opened(report);
    }
    if (!report.sharedWith().contains(company)) {
      return Answer.notFound();
    }
    Set<String> blocked;
    try {
      blocked = blockList.blockedBy(report.ownerCompany());
    } catch (RuntimeException e) {
      // Without the list we cannot know, so nobody but the owner gets in.
      log.warn("Report {} stays closed: the block list failed", reportId, e);
      return Answer.tryAgainLater();
    }
    return blocked.contains(company) ? Answer.notFound() : Answer.opened(report);
  }
}
