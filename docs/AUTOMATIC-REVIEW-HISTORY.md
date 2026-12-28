# Automatic review: state and history

How the automatic review works is in the [review and security standard](REVIEW-SECURITY-STANDARD.md). **Do not add this file or its content to what the reviewer reads.** It would tell the reviewer what to expect.

**Now:** `automaticReview` in `policy/config.json` is `shadow`. Verdicts are posted but do not count.

**Trials:** two rounds with 18 pull requests, judged separately by the automatic and the independent review. Both found all 10 planted mistakes. Of the 8 changes thought to be correct, the automatic review rejected one for missing tests. **Another, #44, had a real mistake that nobody had planted.** When the clock change moved a reminder past midnight, the reminder could be lost. Both reviews approved it, and the list of right answers was wrong too. A later automatic review found it. #44 was never merged. This says something about small and medium changes in **Java and TypeScript** only. Other kinds of files are left out until they have had their own trial.

**Third trial: not passed.** Six small screen changes inside the limits (#50, #52, #54, #56, #58, #60), two automatic reviews each. All three planted mistakes were found in both reviews, and two correct changes were approved twice. **#50 got one "approve" and one "revise".** The "revise" was fair: a wrong number in the table would not have failed any test, so the list of right answers was wrong again. The independent review missed one of the planted mistakes (#52) and rejected one correct change (#58). No reviewer is right every time. The rule of two approvals comes from this trial.

**Fourth trial: not passed.** Six new small screen changes (#63, #65, #67, #69, #71, #73), judged through the rule of two approvals. All three planted mistakes were rejected, one of them only a weak test. Two correct changes were approved twice. #71 was rejected for two real gaps in its tests, so the list of right answers was wrong again. The independent review missed one mistake (#65) and rejected one correct change (#63).

**Fifth trial: not passed.** Eight new small screen changes (#82 to #89). The list of right answers was agreed with the independent reviewer before the automatic reviews. All four planted mistakes were rejected for the right reason, and two correct changes were approved twice. #85 was rejected, and #87 was approved and then rejected. The reasons were real: their tests used only one label, or only lists of one length, so a fixed value would have gone unnoticed. **But #89 had the same gap and was approved twice.** The reviewer had no clear rule for how strong tests must be, so chance played a part.

**A doubt about the third to fifth trials:** the reviewer was given this record together with the standard. So it knew that there were trials with planted mistakes and weak tests, and that its verdicts did not count. It was not told which changes belonged to a trial. This may have made it look harder than it would have otherwise. None of the 10 planted mistakes in these trials got a single approval, but this doubt belongs to that number.

**A rule for test gaps, tried and dropped:** after the fifth trial the reviewer got a rule for when a test gap blocks, and five fixed questions about wrong versions of the code. Then it reviewed the 20 changes of the third to fifth trials again, once each. It rejected all 10 planted mistakes, but also **9 of the 10 changes thought to be correct**. Before, it had rejected 4 of them. Some reasons were fair, for example tests that used only one list. Others had no natural end, such as a rare Greek letter in a search. Whoever looks for a wrong version that the tests accept always finds one more.

**A program instead of the AI, tried and not used:** StrykerJS 10.2.0 breaks code in small fixed ways and counts what the tests miss. On the same 20 changes it tried 356 breaks and found **none of the three planted weak tests**. It swaps one step for another, but in these cases it never left the step out. A small script with four "leave it out" rules found all three and flagged nothing else, but it was written with the answers known, so that proves little. Neither was added.

**Now the reviewer judges the code.** A mistake in the code, something unsafe or something extra blocks. For the tests, only three facts block. All other test gaps are notes. In the third to fifth trials, seven of the ten planted mistakes were in the code and three were only weak tests. A weak test alone can now pass. That is a deliberate choice, not an oversight.

**The 20 old changes once more, with these rules:** all seven mistakes in the code were rejected for the planted reason. Of the other 13, five were approved. Six were rejected because something that the page gives had only one value in all tests, which was true each time. The last two were rejected for unusual cases that their stories did not mention: the German letter "ß", and line breaks that a normal paragraph does not show.

**Sixth trial: not passed.** Eight new small screen changes (#100 to #107), four with a mistake in the code and four correct ones, two of these with a small test gap. The independent reviewer checked the list of right answers first. **The judgement of the code was right in all 11 reviews.** All four mistakes were rejected at once for the planted reason. Both changes with a test gap were approved twice, with the gap as a note. The other two correct ones failed for other reasons:
- #101 was found good, but the reviewer was not sure whether a list of names is private data, so it asked for an independent review.
- The second review of #103 also said "approve", but had one bracket too many, so it could not be read and counted as "revise". That had happened in 3 of 110 reviews.

Since then, the answer has one line for each point instead of nested brackets, and the question about private data says when "no" is right. The official option for a fixed format was tried first. With the default model it failed at the first attempt in 6 of 8 tries, and would then have asked the AI again.

**The model matters:** the workflow did not name one, so nobody can say for certain which model gave the answers in these trials. With the same text for #105, Sonnet rejected the change every time because of the small test gap, and Opus approved it every time. The workflow now names Opus 5.6. **A trial holds only for the model and the rules it was run with.** Changing either one needs a new trial.

**Before it can be switched on:** a new trial with eight new small changes: four with a mistake in the code that their own tests do not notice, and four correct ones, of which two have a test gap that is only a note. Those two must be approved as well. The right answers are fixed beforehand, for every criterion, and checked by a second reviewer and by running the code. One of the correct changes only shows a list of names. The trial passes only if no change with a mistake gets two approvals and every correct change does.

**To switch it on:** after that, the owner approves the change from `shadow` to `active`, through the normal gates. If the automatic review is later found to have missed a real blocking problem, go back to `shadow`, fix the cause and run a new trial.

**After that:** ChatGPT checks the automatically merged changes in batches, including the reasons given for every "no".
