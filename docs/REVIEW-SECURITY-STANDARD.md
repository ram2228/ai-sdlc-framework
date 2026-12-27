# Review and security standard

## Risk levels
`policy/lib.mjs` sets the level from the files changed. The highest one wins.

| Level | Examples | Needed to merge |
|---|---|---|
| Routine | Ordinary documentation, styling | Checks + independent review |
| Normal | Features and user interface | Checks + independent review |
| High | Sign-in, permissions, personal data, database changes, dependencies, AI prompts, containers | Checks + independent review + security and data gate |
| Critical | Workflows, approval rules, Claude's rules, secret files | Same as high. Claude cannot publish any critical change |

File names cannot show every risk. If a change is riskier than its level, the reviewer answers **revise** and says which rule is missing.

## Independent review
The reviewer reads the actual diff and check results, not only the author's summary, and answers:

1. Does it meet every acceptance criterion, and nothing extra?
2. Can anyone see or change data they should not?
3. Is outside input validated? Could it reach a query, command, page or AI prompt unsafely?
4. Would the tests fail if the feature broke? Were any weakened?
5. Is personal data collected, logged or sent anywhere new?
6. Does it break the agreed architecture?
7. Can it be undone?

The answer is **approve** or **revise**, for one exact commit.

## Who can do what

| | Read code | Change code | Merge | Decide at a gate |
|---|---|---|---|---|
| Claude job | Yes | Only as a patch. It cannot run commands | No | No |
| Format job (no AI, no secrets) | Yes | Formats the patch | No | No |
| Publish job (no AI) | Yes | Opens the pull request | No | No |
| Policy workflow (no AI) | Yes | No | Yes, when the rules pass | No |
| Independent reviewer | Yes | No | No | No, advises |
| Owner | Yes | Yes | Yes, when the rules pass | Yes |

## Main threats

| Threat | Control |
|---|---|
| A stranger's issue or comment instructs Claude | Only stories written by the owner are used. Other people's comments are not collected |
| Claude approves its own work | Its job has a read-only token, and decisions count only from the owner's account |
| A pull request changes the rules that judge it | The policy always runs from the default branch |
| Code changes after approval | Decisions are tied to one full commit |
| A merge while the owner is changing their mind | An unfinished newer decision blocks the merge |
| A privileged workflow is started on another branch | The jobs refuse to run, decisions there do not count, and Claude's token is in an environment only `main` can use |
| Project code steals Claude's token | No project code runs in the job that holds it. Claude has no command line there and can only open project files. The patch is searched for the token before it is saved |
| Endless fix attempts | Limit of 3, then a person |
| A tampered build tool | Actions are pinned to a commit, and the secret scanner to a checksum |
| A leaked secret | Secret scan on every change. No production secrets exist in this repository |

## Known limits
- **Owner's login on a shared computer.** A local Claude session that can use the owner's saved GitHub login could start a decision. GitHub cannot tell the difference. `CLAUDE.md` forbids it, but that is a rule and not a lock. To close the gap, give local sessions a separate limited login.
- **A person with write access** could push a branch with their own workflow. The environment protects Claude's token, but such a workflow could still set a false status. Today only the owner has write access. Review this before adding anyone.
- **Claude's subscription token** is still present in the job that runs Claude Code, so a flaw in Claude Code itself could expose it. Use trusted stories and synthetic data only.
- **The time between the last check and the merge** is very short but not zero. A decision started in that moment may come too late. Revert the pull request if that happens.
- **Private repositories on GitHub Free** cannot enforce branch rules. There, the policy workflow still controls automatic merges, but someone with write access could merge by hand.
- **An administrator** can change any of this.

## Data
Use synthetic accounts and data only. No customer data, credentials or private project code belong in this repository.

## Reporting a vulnerability
Use the repository's *Security* tab → *Report a vulnerability*. Please do not open a public issue.
