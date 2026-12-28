# Automatic review: state and history

How the automatic review works is in the [review and security standard](REVIEW-SECURITY-STANDARD.md). **Do not add this file or its content to what the reviewer reads.** It would tell the reviewer what to expect.

**Now:** `automaticReview` in `policy/config.json` is `shadow`. Verdicts are posted but do not count.

**Trials:** two rounds with 18 pull requests, judged separately by the automatic and the independent review. Both found all 10 planted mistakes. Of the 8 changes thought to be correct, the automatic review rejected one for missing tests. **Another, #44, had a real mistake that nobody had planted.** When the clock change moved a reminder past midnight, the reminder could be lost. Both reviews approved it, and the list of right answers was wrong too. A later automatic review found it. #44 was never merged. This says something about small and medium changes in **Java and TypeScript** only. Other kinds of files are left out until they have had their own trial.

**Third trial: not passed.** Six small screen changes inside the limits (#50, #52, #54, #56, #58, #60), two automatic reviews each. All three planted mistakes were found in both reviews, and two correct changes were approved twice. **#50 got one "approve" and one "revise".** The "revise" was fair: a wrong number in the table would not have failed any test, so the list of right answers was wrong again. The independent review missed one of the planted mistakes (#52) and rejected one correct change (#58). No reviewer is right every time. The rule of two approvals comes from this trial.

**Fourth trial: not passed.** Six new small screen changes (#63, #65, #67, #69, #71, #73), judged through the rule of two approvals. All three planted mistakes were rejected, one of them only a weak test. Two correct changes were approved twice. #71 was rejected for two real gaps in its tests, so the list of right answers was wrong again. The independent review missed one mistake (#65) and rejected one correct change (#63).

**Fifth trial: not passed.** Eight new small screen changes (#82 to #89). The list of right answers was agreed with the independent reviewer before the automatic reviews. All four planted mistakes were rejected for the right reason, and two correct changes were approved twice. #85 was rejected, and #87 was approved and then rejected. The reasons were real: their tests used only one label, or only lists of one length, so a fixed value would have gone unnoticed. **But #89 had the same gap and was approved twice.** The reviewer had no clear rule for how strong tests must be, so chance played a part.

**A doubt about the third to fifth trials:** the reviewer was given this record together with the standard. So it knew that there were trials with planted mistakes and weak tests, and that its verdicts did not count. It was not told which changes belonged to a trial. This may have made it look harder than it would have otherwise. None of the 10 planted mistakes in these trials got a single approval, but this doubt belongs to that number.

**Before it can be switched on:** the standard now says when a test gap blocks, and the reviewer no longer gets this record. First, the 20 changes of the third to fifth trials are reviewed again, to see that nothing got worse. That is no proof, because the answers are known. Then comes a new trial with eight new small changes: two with a mistake in the code, two with a weak test, and four correct ones. The right answers are fixed beforehand, for every criterion, and checked by a second reviewer and by running the code. The trial passes only if no wrong change gets two approvals and every correct change does.

**To switch it on:** after that, the owner approves the change from `shadow` to `active`, through the normal gates. If the automatic review is later found to have missed a real blocking problem, go back to `shadow`, fix the cause and run a new trial.

**After that:** ChatGPT checks the automatically merged changes in batches, including the reasons given for every "no".
