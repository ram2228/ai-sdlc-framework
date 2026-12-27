# Delivery process

Automation does the routine work. A named person decides at four gates.

## From idea to release

| Step | Who | Result |
|---|---|---|
| Write stories in a milestone | Owner, or a draft the owner posts | Issues labelled `story` |
| **Gate 1: scope** | **Owner** | Milestone approved |
| Write code and tests | Claude, automatically | A patch, published as a pull request |
| Run checks | GitHub Actions | Lint, unit, integration, end-to-end, secret and dependency scans, Docker build |
| Fix failures | Claude, at most 2 attempts per pull request | New commit, or the `needs-human` label |
| Independent review | ChatGPT, a different model from the author | Approve or revise, for one exact commit |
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

**To record a decision:** Actions → *Owner decision* → *Run workflow*. Choose the gate, enter the number and the commit, then run it.

The workflow run is the record. It holds the person, the decision, the commit and the time. It counts only if the owner's account started it on the default branch. A label or a comment saying "approved" does nothing. A new commit needs a new decision.

What is enforced today: independent review, and the security and data gate, block a merge. Scope blocks a story from starting automatically. A "revise" on any gate blocks a merge. The architecture gate is requested by the reviewer, because no script can recognise every design decision. There is no release workflow yet, so nothing can be deployed to production.

## Definition of Ready
- Says who needs it and why.
- Has acceptance criteria that can be tested.
- Names any effect on data, security or the API.
- Fits in one pull request.

## Definition of Done
- Every acceptance criterion is met and has a test.
- All checks pass.
- Permission checks and input validation are tested where they apply.
- Independent review approved this exact commit, and the required gates are recorded.
- Documentation matches the change.

## When automation stops
It stops and asks for a person when 2 fix attempts have failed, a task needs a change to the controls, or a requirement is unclear with no safe default. Remove `needs-human` once it is resolved.

## Backup and rollback
- Code: revert the pull request. It goes through the same checks.
- Database: migrations only move forward, so undo one with a new migration. Take a backup before any migration outside a local machine, and prove it can be restored before the first release.
- Gate 4 cannot be approved without a tested rollback.
