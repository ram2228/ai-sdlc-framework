# Review and security standard

## Risk levels
`policy/lib.mjs` sets the level from the files changed, and from signs of database code in the changed text. The highest one wins.

| Level | Examples | Needed to merge |
|---|---|---|
| Routine | Ordinary documentation, styling | Checks + independent review |
| Normal | Features and user interface | Checks + independent review |
| High | Sign-in, permissions, personal data, database changes and queries, dependencies, AI prompts, containers | Checks + independent review + security and data gate |
| Critical | Workflows, approval rules, Claude's rules, secret files | Same as high. Claude cannot publish any critical change |

File names and text patterns cannot show every risk. If a change is riskier than its level, the reviewer answers **revise** and says which rule is missing.

## Independent review
The reviewer reads the actual diff and check results, not only the author's summary, and answers:

1. Does it meet every acceptance criterion, and nothing extra?
2. Can anyone see or change data they should not?
3. Is outside input validated? Could it reach a query, command, page or AI prompt unsafely?
4. Would the tests fail if a criterion broke, by the rule below? Were any weakened?
5. Is personal data collected, logged or sent anywhere new?
6. Does it break the agreed architecture?
7. Can it be undone?

The answer is **approve** or **revise**, for one exact commit.

### When a mistake or a test gap blocks
**A mistake in the code** blocks when an input or action that the story allows gives a result that breaks a criterion. It does not matter how rare that case is.

**A test gap** blocks when all of these are true:

1. A criterion of the story clearly asks for the behaviour.
2. There is a small and realistic wrong version of the changed code that breaks it: a condition or limit is wrong, missing or added, a step is missing or swapped, something is not updated, the order is wrong, or a value that the page gives is replaced by a fixed one.
3. The story allows the input or action that shows the difference.
4. All tests in the change would still pass.
5. A user would notice the difference. How the code works inside does not matter.

Whoever reports a test gap names the criterion, the exact wrong version, the input or action, and the right and the wrong result. Without all of these, or when it is not clear that the wrong version is realistic, it is a note and does not block.

- A value or list that the page gives can be different on another page. So the tests need at least two different ones, or a fixed value could go unnoticed. If the story itself fixes the value, one is enough.
- A wrong version changes, removes or adds a condition or step in the logic that the change already has. For example, an extra condition that hides a button in a case where the story wants it. Imagined new features or attributes that the change does not have do not count, because there is no end to them. The exception: the criterion itself says that something must not be there, for example "only", "nothing else" or "no button".
- Something extra that really is in the code is not a test gap. It is judged as code: it blocks when it breaks a criterion or goes beyond the story.
- Judge what a person can do in a real browser, not only what a test can trigger.
- Inputs that the story rules out do not count.

## Automatic first-pass review
A second Claude job reviews low-risk changes. It has no tools, starts fresh, and sees only the story, the rules from `main` and the complete change. A job without AI then checks its answer.

**It is not an independent review.** The same AI family writes and reviews the code, so both can miss the same thing.

- It covers routine and normal changes only. `canReviewAutomatically` in `policy/lib.mjs` lists what is left out: everything high or critical, code that calls the database layer, new libraries, containers, build and tool settings, scripts, schemas, generated or binary files, removed files, and every file that is not TypeScript. Java is left out because a Java file can use other classes without naming their files, so the policy cannot follow them. One such file excludes the whole pull request.
- **It works only in folders the owner has listed** in `automaticFolders` in `policy/config.json`. This is the main limit. List only folders with screens that show public or harmless data. Never list code for business rules, data access or access rights. Without a list, nothing qualifies. Shared code with a usual name, such as `utils`, `hooks` or `useGates.ts`, is left out even inside a listed folder. Other names are not recognised, so do not keep shared code in a listed folder.
- It covers at most 100 changed lines in the whole pull request, tests included. A small change can still be wrong.
- As a second net, it leaves out code about dates and times, money, parallel work, access and people, or browser storage and tracking. The policy looks for telling words in the file names and in the whole text of each changed code file, tests included. For loading code such as `fetch` and `await`, it looks only near the change, because most pages contain some. Names such as `nextRun` or `totalprice` are not recognised, so this net has holes.
- Screen code and its tests qualify only if the whole file stays on the screen: no browser globals such as `window`, no raw HTML or links, no way to run text as code or send messages, no new objects except a few harmless ones, and no imports except React, the usual test tools in tests, and files in the same folder or below it. Loading data with `fetch` is the one exception, and only away from the change. The forbidden names are refused wherever they stand, so a harmless `open` needs an independent review too. This reads text and is **not a sandbox**: it catches ordinary code, but code written to deceive can still get round it. Against that stand the folder list, the reviews, and the rule that only the owner writes stories.
- The policy reads each changed code file in full and checks that it is exactly the file in the pull request. If not, there is no automatic review.
- **Every local file that the change uses must pass the same rules in full**, also when it is not part of the change, and also the files that those files use. Otherwise a harmless screen could hand the risky work to a helper. A screen may not start to use a file that loads data. If the policy cannot tell for certain which file is meant, or cannot read it, there is no automatic review.
- **Two separate reviews must both approve** the same commit and the same story text, with the rules that are on `main` at that moment. The second starts only after the first has approved. One "revise", or a review that failed, was cancelled or timed out, blocks for good: no later review of that commit and story can take it away. Running the same run again on GitHub replaces its old answer, so that counts as "revise" too. After that, only a new commit, a new story text or an independent review helps. Two reviews by the same AI are **not** independent of each other. They catch an answer that varies, not a mistake that both miss.
- It counts for one full commit and the exact text of the story. Editing the story cancels it. The answer must cover every acceptance criterion in the story, each exactly once, with evidence. A missing, unclear, late or incomplete answer means revise.
- The reviewer must also say whether the change affects access, the separation of companies or people, or private data. Only a clear "no" with a reason counts. "Yes", "uncertain" or no answer means that an independent review is needed. The code in `policy/lib.mjs` enforces this. It catches honest doubt, but a wrong "no" is possible, so it is not a security boundary.
- The checks must still pass, and the owner can still say revise.

Its state and history are in [Automatic review: state and history](AUTOMATIC-REVIEW-HISTORY.md).

## Who can do what

| | Read code | Change code | Merge | Decide at a gate |
|---|---|---|---|---|
| Claude job | Yes | Only as a patch. It cannot run commands | No | No |
| Format job (no AI, no secrets) | Yes | Formats the patch | No | No |
| Automatic reviewer (AI, no tools) | Only the change it is given | No | No | No, a first-pass verdict on low-risk changes |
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
| A filled-in form is sent by accident | The owner must type the verdict and the number. Without that, the run fails and does not count |
| A merge while the owner is changing their mind | An unfinished newer decision blocks the merge |
| A privileged workflow is started on another branch | The jobs refuse to run, decisions there do not count, and Claude's token is in an environment only `main` can use |
| Project code steals Claude's token | No project code runs in the job that holds it. Claude has no command line there and can only open project files. The patch is searched for the token before it is saved |
| Endless fix attempts | Limit of 3, then a person |
| A tampered build tool | Actions are pinned to a commit, and the secret scanner to a checksum |
| A change tries to talk the reviewer into approving | It is marked as data, the reviewer has no tools, and the answer must pass a strict check. Risky files never qualify |
| A leaked secret | Secret scan on every change. No production secrets exist in this repository |

## Known limits
- **Owner's login on a shared computer.** A local Claude session that can use the owner's saved GitHub login could start a decision. GitHub cannot tell the difference. `CLAUDE.md` forbids it, but that is a rule and not a lock. To close the gap, give local sessions a separate limited login. In the same way, anyone who uses the owner's signed-in browser can decide in the owner's name. The typed confirmation stops accidents, not a person. Lock the computer.
- **A person with write access** could push a branch with their own workflow. The environment protects Claude's token, but such a workflow could still set a false status. Today only the owner has write access. Review this before adding anyone.
- **Claude's subscription token** is still present in the job that runs Claude Code, so a flaw in Claude Code itself could expose it. Use trusted stories and synthetic data only.
- **The time between the last check and the merge** is very short but not zero. Before merging, the policy reads everything twice more and stops if any input has changed, but GitHub offers no way to lock all of it during the merge call. GitHub itself refuses a different commit. Any other change in that moment may come too late. Revert the pull request if that happens.
- **Old review results.** GitHub lists at most about 1,000 review runs. A "revise" that is older than that would no longer be seen for a pull request that is still open. Close such old pull requests.
- **Private repositories on GitHub Free** cannot enforce branch rules. There, the policy workflow still controls automatic merges, but someone with write access could merge by hand.
- **An administrator** can change any of this.

## Data
Use synthetic accounts and data only. No customer data, credentials or private project code belong in this repository.

## Reporting a vulnerability
Use the repository's *Security* tab → *Report a vulnerability*. Please do not open a public issue.
