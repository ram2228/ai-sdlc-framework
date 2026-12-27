# Review and security standard

## Risk levels
`policy/lib.mjs` sets the level from the files changed. The highest one wins.

| Level | Examples | Needed to merge |
|---|---|---|
| Routine | Ordinary documentation, styling | Checks + independent review |
| Normal | Features and user interface | Checks + independent review |
| High | Sign-in, permissions, personal data, database changes, dependencies, AI prompts, containers | Checks + independent review + security and data gate |
| Critical | Workflows, approval rules, Claude's rules, secret files | Same as high. Claude cannot publish changes to `.github/` or `policy/` |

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
| Claude job | Yes | Only as a patch | No | No |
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
| Code changes after approval | Decisions are tied to one commit |
| Endless fix attempts | Limit of 2, then a person |
| A tampered build tool | Actions are pinned to a commit, and the secret scanner to a checksum |
| A leaked secret | Secret scan on every change. No production secrets exist in this repository |

## Known limits
- **Owner's login on a shared computer.** A local Claude session that can use the owner's saved GitHub login could start a decision. GitHub cannot tell the difference. `CLAUDE.md` forbids it, but that is a rule and not a lock. To close the gap, give local sessions a separate limited login.
- **Claude's subscription token** is present in the job that runs Claude. That job sees only trusted stories, but project code runs there too.
- **Private repositories on GitHub Free** cannot enforce branch rules. There, the policy workflow still controls automatic merges, but someone with write access could merge by hand.
- **An administrator** can change any of this.

## Data
Use synthetic accounts and data only. No customer data, credentials or private project code belong in this repository.

## Reporting a vulnerability
Use the repository's *Security* tab → *Report a vulnerability*. Please do not open a public issue.
