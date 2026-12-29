# Delivery process

Automation does the routine work. A named person decides at four gates.

## From idea to release

| Step | Who | Result |
|---|---|---|
| Write stories in a milestone | Owner, or a draft the owner posts | Issues labelled `story` |
| **Gate 1: scope** | **Owner** | Milestone approved |
| Write code and tests | Claude, automatically | A patch, published as a pull request |
| Run checks | GitHub Actions | Lint, unit, integration, end-to-end, secret and dependency scans, Docker build |
| Fix failures | Claude, at most 3 attempts per pull request | New commit, or the `needs-human` label |
| First-pass review of low-risk changes | A separate Claude job | Two approvals replace the independent review, for small changes in the listed folders only |
| Independent review of all other changes | ChatGPT, a different model from the author | Approve or revise, for one exact commit |
| **Gate 2: architecture** | **Owner** | Design decision approved |
| **Gate 3: security and data** | **Owner** | Needed for every high or critical change |
| Merge | Policy workflow, automatically | Next approved story starts |
| **Gate 4: production** | **Owner** | Release approved |

Work is tracked with issues, labels and milestones. One story is in progress at a time.

## The four gates

| Gate | Question | When |
|---|---|---|
| Scope | Are we building the right thing? | Once per milestone, and again if its goal changes |
| Architecture | Can we live with this for years? | For the baseline, and for a new service, data store, framework or external provider |
| Security and data | Who can see what, and what if it leaks? | For every high or critical pull request |
| Production | Is it ready, and can we roll it back? | For every release |

**To record a decision:** when checks pass, the pull request gets a comment that lists the decisions needed and the commit. Open the form linked there, tick what you are deciding, paste the commit (for scope, the code of the milestone), type `APPROVE` or `REVISE` and the number in the last box, and run it. One run can cover several decisions, but scope is recorded alone. If the code of the milestone is missing or old, nothing is recorded and the failed run shows the right one. Claude may fill in the rest of the form, but never the last box, and only after the owner says they are ready.

The workflow run is the record. It holds the person, the decision, the commit and the time. It counts only if the owner's account started it on the default branch, for the full commit or the exact text of the milestone. A label or a comment saying "approved" does nothing, and a new commit needs a new decision. While a newer decision is still being recorded, the pull request cannot merge.

The independent review is done by someone other than the owner. The owner records its result with a link to the review, and it does not count without one. That is not the owner's own review.

What is enforced today:
- Every merge needs an independent review. The only exception is a small, low-risk change that qualifies for the [automatic review](REVIEW-SECURITY-STANDARD.md#automatic-first-pass-review): there, two automatic approvals are enough, and Claude's pull request then merges without the owner.
- The exception holds only for an open issue labelled `story` in an open milestone whose scope the owner approved. If that is no longer true, the owner is asked.
- A scope approval holds for the exact title and description of the milestone. Editing either one ends it. **It does not list the stories:** a story added later is covered too. So say in the description what belongs in the milestone. To stop it, withdraw the scope or close the milestone.
- The security and data gate blocks high and critical changes.
- The architecture gate blocks new libraries, containers and services. Other design changes depend on the reviewer noticing them.
- "Revise" on any gate blocks a merge.
- Automation starts a story only while its milestone is open and its scope approval holds.
- There is no release workflow yet, so nothing can be deployed to production.

**Only start *Owner decision*, *Policy* and *Claude work* from `main`.** GitHub also lets you pick another branch. These workflows refuse to run there, and decisions made there do not count.

## Definition of Ready
- Says who needs it and why.
- Has acceptance criteria that can be tested.
- Names any effect on data, security or the API.
- Fits in one pull request.

## Definition of Done
- Every acceptance criterion is met and has a test.
- All checks pass.
- Permission checks and input validation are tested where they apply.
- Independent review, or two automatic approvals where they are enough, approved this exact commit, and the required gates are recorded.
- Documentation matches the change.

## When automation stops
It stops and asks for a person when 3 fix attempts have failed, a task needs a change to the controls, or a requirement is unclear with no safe default. Remove `needs-human` once it is resolved.

## Backup and rollback
- Code: revert the pull request. It goes through the same checks.
- Database: migrations only move forward, so undo one with a new migration. Take a backup before any migration outside a local machine, and prove it can be restored before the first release.
- Gate 4 cannot be approved without a tested rollback.
