// Talks to GitHub. It always runs from the default branch, never from a pull request's own code.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  acceptanceCriteria,
  canReviewAutomatically,
  checkReview,
  evaluate,
  isConfirmed,
  isManifest,
  isReviewLink,
  isScopeApproved,
  isSmall,
  localImports,
  needsText,
  nextFixStep,
  parseAutomaticReview,
  parseDecisions,
  pickNextStory,
  NEEDS_INDEPENDENT,
  protectedPaths,
  scopeFingerprint,
  storyFingerprint,
} from './lib.mjs';

const config = JSON.parse(readFileSync(new URL('./config.json', import.meta.url)));
const { GITHUB_REPOSITORY: repo, GITHUB_TOKEN: token, GITHUB_API_URL: api = 'https://api.github.com' } = process.env;

async function gh(method, path, body) {
  const res = await fetch(`${api}/repos/${repo}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
    },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

async function list(path, key) {
  const out = [];
  for (let page = 1; page <= 30; page++) {
    const data = await gh('GET', `${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    const items = key ? data[key] : data;
    out.push(...items);
    if (items.length < 100) break;
  }
  return out;
}

const defaultBranch = async () => (await gh('GET', '')).default_branch;
const comment = (number, body) => gh('POST', `/issues/${number}/comments`, { body });
const label = (number, name) => gh('POST', `/issues/${number}/labels`, { labels: [name] });
const dispatch = (workflow, ref, inputs) => gh('POST', `/actions/workflows/${workflow}/dispatches`, { ref, inputs });

async function loadDecisions(branch) {
  const runs = await list(`/actions/workflows/${config.decisionWorkflow}/runs?event=workflow_dispatch`, 'workflow_runs');
  return runs.flatMap((r) => parseDecisions(r, { ownerId: config.ownerId, defaultBranch: branch }));
}

async function loadAutomatic(branch, pr) {
  if (config.automaticReview === 'off') return { mode: 'off', reviews: [] };
  // The commit with the rules of today. A review that used older rules is not an approval.
  const { sha: rules } = await gh('GET', `/commits/${branch}`);
  const runs = await list(`/actions/workflows/${config.reviewWorkflow}/runs?event=workflow_dispatch`, 'workflow_runs');
  const context = { defaultBranch: branch, reviewWorkflow: config.reviewWorkflow };
  // Without a trusted story there is nothing to review against.
  const issue = await loadStory(pr).catch(() => null);
  return { mode: config.automaticReview, folders: config.automaticFolders, issue, story: issue?.fingerprint ?? null, rules, reviews: runs.map((r) => parseAutomaticReview(r, context)).filter(Boolean) };
}

async function latestCi(sha) {
  const { workflow_runs: runs } = await gh('GET', `/actions/workflows/${config.ciWorkflow}/runs?head_sha=${sha}&per_page=20`);
  // GitHub holds back the run it starts itself for a pull request opened by a workflow ("action_required").
  // No check ran in it, so it says nothing about the code.
  const newest = runs.filter((r) => r.conclusion !== 'action_required').sort((a, b) => b.run_number - a.run_number)[0];
  if (!newest || newest.status !== 'completed') return { state: 'pending', run: newest };
  return { state: newest.conclusion === 'success' ? 'success' : 'failure', run: newest };
}

// GitHub does not count checks from a run that a workflow started ("workflow_dispatch") towards the merge rules.
// This repeats the real result of every required check in the newest run as a commit status, which does count.
// Statuses stay on a commit, so once reported they are kept in step with every newer run, whatever started it.
async function reportChecks(sha, { state, run }) {
  const { statuses } = await gh('GET', `/commits/${sha}/status?per_page=100`);
  const reported = statuses.some((s) => config.requiredChecks.includes(s.context));
  if (!reported && run?.event !== 'workflow_dispatch') return;
  const jobs = state === 'pending' ? [] : await list(`/actions/runs/${run.id}/jobs?filter=latest`, 'jobs');
  for (const name of config.requiredChecks) {
    const passed = jobs.some((j) => j.name === name && j.head_sha === sha && j.conclusion === 'success');
    await gh('POST', `/statuses/${sha}`, {
      state: state === 'pending' ? 'pending' : passed ? 'success' : 'failure',
      context: name,
      description: state === 'pending' ? 'Waiting for the newest CI run' : `${passed ? 'Passed' : 'Did not pass'} in CI run ${run.run_number}`,
      target_url: run?.html_url,
    });
  }
}

async function requestFix(pr, reason, branch) {
  const runs = await list(`/actions/workflows/${config.workWorkflow}/runs?event=workflow_dispatch`, 'workflow_runs');
  const title = `claude mode=fix number=${pr.number}`;
  const attempts = runs.filter((r) => r.display_title === title).length;
  if (nextFixStep({ attempts, maxFixAttempts: config.maxFixAttempts }) === 'stop') {
    if (pr.labels.some((l) => l.name === 'needs-human')) return;
    await label(pr.number, 'needs-human');
    await comment(pr.number, `Automation stopped after ${attempts} fix attempts (${reason}). A person needs to look at this.`);
    return;
  }
  await dispatch(config.workWorkflow, branch, { mode: 'fix', number: String(pr.number) });
}

async function startNextStory(branch) {
  const open = await list('/pulls?state=open');
  if (open.some((p) => p.head.ref.startsWith('claude/'))) return console.log('A Claude pull request is still open.');
  const decisions = await loadDecisions(branch);
  const newestFirst = decisions.filter((d) => d.kind === 'scope' && d.verdict === 'approve').sort((a, b) => b.runNumber - a.runNumber);
  const milestones = [...new Set(newestFirst.map((d) => d.number))];
  for (const number of milestones) {
    if (!isScopeApproved(decisions, await gh('GET', `/milestones/${number}`).catch(() => null))) {
      console.log(`Milestone ${number}: closed, changed since it was approved, or the scope was withdrawn.`);
      continue;
    }
    const story = pickNextStory(await list(`/issues?milestone=${number}&state=open`), [config.ownerId]);
    if (!story) continue;
    await label(story.number, 'in-progress');
    await dispatch(config.workWorkflow, branch, { mode: 'implement', number: String(story.number) });
    return console.log(`Started story #${story.number}`);
  }
  console.log('No approved story is waiting.');
}

async function readFile(path, ref) {
  const url = `/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${ref}`;
  return Buffer.from((await gh('GET', url)).content, 'base64').toString('utf8');
}

// The text of a changed code file, only if it is exactly the file in the pull request. GitHub names every file by a
// hash of its content, so a cut-off, wrongly encoded or newer file does not match. Without the text there is no automatic review.
async function readExact(file, ref) {
  try {
    const { content } = await gh('GET', `/contents/${file.filename.split('/').map(encodeURIComponent).join('/')}?ref=${ref}`);
    const bytes = Buffer.from(content, 'base64');
    const hash = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    return hash === file.sha ? bytes.toString('utf8') : undefined;
  } catch {
    return undefined;
  }
}

// The local files that a small change uses, directly or through other files, with their exact text.
// On any doubt it returns less or nothing, and then there is no automatic review.
async function loadSource(files, ref) {
  if (!isSmall(files) || !files.every((f) => f.text)) return undefined;
  try {
    const { tree, truncated } = await gh('GET', `/git/trees/${ref}?recursive=1`);
    if (truncated) return undefined;
    // Only ordinary files. A link or a submodule could point anywhere.
    const blobs = new Map(tree.filter((e) => e.type === 'blob' && /^100/.test(e.mode)).map((e) => [e.path, e.sha]));
    const paths = new Set(blobs.keys());
    const texts = new Map(files.map((f) => [f.filename, f.text]));
    let todo = [...texts.keys()];
    while (todo.length) {
      // Never hand over a part. The rules allow fewer files than this anyway.
      if (texts.size > 100) return undefined;
      const used = new Set(todo.flatMap((path) => localImports(path, texts.get(path) ?? '', paths)));
      todo = [...used].filter((path) => path && !texts.has(path));
      await Promise.all(todo.map(async (path) => texts.set(path, await readExact({ filename: path, sha: blobs.get(path) }, ref))));
    }
    return { paths, texts };
  } catch {
    return undefined;
  }
}

// Adds the full text of dependency manifests, before and after, so new libraries can be found.
// Small changes also get the full text of their code files, to see what the code is about.
async function withText(files, pr) {
  const small = isSmall(files);
  const { merge_base_commit: base } = await gh('GET', `/compare/${pr.base.sha}...${pr.head.sha}`);
  return Promise.all(
    files.map(async (file) => {
      if (small && needsText(file)) return { ...file, text: await readExact(file, pr.head.sha) };
      if (!isManifest(file.filename) || file.status === 'removed') return file.status === 'removed' ? { ...file, before: '', after: '' } : file;
      const before = file.status === 'modified' ? await readFile(file.filename, base.sha) : '';
      return { ...file, before, after: await readFile(file.filename, pr.head.sha) };
    }),
  );
}

// One comment per commit, with everything the owner needs to fill in the form.
async function askOwner(pr, { risk, missing, rejected }, ci) {
  if (ci !== 'success' || !missing.length || rejected.length) return;
  const marker = `<!-- decision-needed ${pr.head.sha} -->`;
  const comments = await list(`/issues/${pr.number}/comments`);
  if (comments.some((c) => c.user.login === 'github-actions[bot]' && c.body.includes(marker))) return;
  const form = `https://github.com/${repo}/actions/workflows/${config.decisionWorkflow}`;
  await comment(
    pr.number,
    `${marker}\n**Checks passed. Decisions needed:** ${missing.join(', ')} (risk: ${risk})\n\n[Open the form](${form}), choose *Run workflow*, and enter number \`${pr.number}\` and commit:\n\n\`\`\`\n${pr.head.sha}\n\`\`\`\n\nIn the last box, type \`APPROVE ${pr.number}\` or \`REVISE ${pr.number}\` yourself. Without it, nothing is recorded.`,
  );
}

// Loads everything fresh from GitHub, judges it and posts the status. Returns null if there is nothing to judge.
async function assess(number, branch) {
  const pr = await gh('GET', `/pulls/${number}`);
  if (pr.state !== 'open' || pr.base.ref !== branch) return null;
  const sha = pr.head.sha;
  const [files, decisions, checks, automatic] = await Promise.all([
    list(`/pulls/${number}/files`).then((f) => withText(f, pr)),
    loadDecisions(branch),
    latestCi(sha),
    loadAutomatic(branch, pr),
  ]);
  const source = await loadSource(files, sha);
  const ci = checks.state;
  await reportChecks(sha, checks);
  const result = evaluate({ number, sha, files, source, decisions, automatic });
  const waiting = [...result.missing, ...result.rejected.map((k) => `${k} said revise`)].join(', ') || 'a decision that is being recorded';
  const description = result.allowed ? `Risk ${result.risk}: all decisions recorded` : `Risk ${result.risk}: waiting for ${waiting}`;
  await gh('POST', `/statuses/${sha}`, {
    state: result.allowed ? 'success' : result.rejected.length ? 'failure' : 'pending',
    context: config.statusContext,
    description: description.slice(0, 140),
  });
  console.log(`#${number} ${sha.slice(0, 7)} | ${description} | CI ${ci} | automatic: ${result.eligible ? 'eligible' : 'not eligible'}, ${result.automaticVerdict ?? 'needs a review'}`);
  const byClaude = pr.head.repo?.full_name === repo && pr.head.ref.startsWith('claude/');
  const about = (item) => item.number === number;
  // Every input of this judgement, to compare it with another reading.
  const inputs = JSON.stringify([
    sha, pr.body, pr.draft, pr.base.ref, pr.base.sha, pr.head.ref, files, ci,
    decisions.filter(about), automatic.mode, automatic.story, automatic.issue?.milestone && scopeFingerprint(automatic.issue.milestone), automatic.reviews.filter(about),
  ]);
  return { pr, sha, result, ci, automatic, inputs, mayMerge: byClaude && !pr.draft && ci === 'success' && result.allowed };
}

async function evaluatePr(number, branch) {
  const first = await assess(number, branch);
  if (!first) return;
  const { pr, sha, result, ci, automatic } = first;
  const sameRepo = pr.head.repo?.full_name === repo;
  if (automatic.mode !== 'off' && automatic.story && result.eligible && sameRepo && !pr.draft && ci === 'success' && !result.automaticVerdict) {
    // One at a time: the second review starts only after the first has approved.
    await dispatch(config.reviewWorkflow, branch, { number: String(number), sha, story: automatic.story });
    // In active mode, wait for the automatic review before asking the owner for anything.
    if (automatic.mode === 'active') return;
  }
  if (automatic.mode === 'active' && result.automaticVerdict === 'pending') return;
  await askOwner(pr, result, ci);

  const byClaude = sameRepo && pr.head.ref.startsWith('claude/');
  if (byClaude && (ci === 'failure' || result.rejected.length)) {
    return requestFix(pr, ci === 'failure' ? 'checks failed' : 'review said revise', branch);
  }
  if (!first.mayMerge) return;
  // One reading takes many calls, so something may change halfway through it. Read everything
  // twice more, and merge only if every input is still the same as in the first reading.
  for (let i = 0; i < 2; i++) {
    const again = await assess(number, branch);
    if (!again?.mayMerge || again.inputs !== first.inputs) return console.log(`#${number} changed. Not merged.`);
  }
  await gh('PUT', `/pulls/${number}/merge`, { sha, merge_method: 'squash' });
  console.log(`Merged #${number}`);
  await dispatch(config.ciWorkflow, branch, {});
  // GitHub does not close the story when a workflow's own token merges. Left open, it could be built again.
  // If the story cannot be trusted or closed, this fails here, so no other story is started.
  const story = await loadStory(pr);
  await gh('PATCH', `/issues/${story.number}`, { state: 'closed', state_reason: 'completed' });
  await startNextStory(branch);
}

// Runs inside the owner-decision workflow. Failing here means the decision does not count.
async function checkDecision() {
  const { NUMBER, SHA: sha, REVIEW_LINK: link, CONFIRM: typed, RUN_ID } = process.env;
  const run = await gh('GET', `/actions/runs/${RUN_ID}`);
  const branch = await defaultBranch();
  const decisions = parseDecisions(
    { ...run, status: 'completed', conclusion: 'success' },
    { ownerId: config.ownerId, defaultBranch: branch },
  );
  if (!decisions.length) {
    throw new Error('Not recorded. Only the owner can decide, on the default branch. Tick at least one box. A pull request needs its full 40-character commit. Scope is recorded alone.');
  }
  const { verdict } = decisions[0];
  if (!isConfirmed(typed, verdict, decisions[0].number)) {
    throw new Error(`Not recorded. In the last box, the owner must type: ${verdict.toUpperCase()} ${decisions[0].number}`);
  }
  const kinds = decisions.map((d) => d.kind);
  if (kinds.includes('scope')) {
    const milestone = await gh('GET', `/milestones/${NUMBER}`);
    if (verdict === 'approve' && !isScopeApproved(decisions, milestone)) {
      throw new Error(`Not recorded. The approval must name the exact text of an open milestone. Read milestone ${NUMBER} again ("${milestone.title}"), and then enter this code as the commit: ${scopeFingerprint(milestone)}`);
    }
    return console.log(`scope ${verdict} recorded for milestone ${NUMBER}`);
  }
  if (kinds.includes('independent-review') && !isReviewLink(link)) {
    throw new Error('Not recorded. The independent review needs an https link to the review itself.');
  }
  const pr = await gh('GET', `/pulls/${NUMBER}`);
  if (pr.head.sha !== sha) throw new Error(`PR #${NUMBER} is now at ${pr.head.sha}. Review that commit first.`);
  const lines = kinds.map((kind) =>
    kind === 'independent-review'
      ? `- independent review → **${verdict}** (done by an outside reviewer; the owner recorded the result)`
      : `- ${kind} gate → **${verdict}** (decided by the owner)`,
  );
  await comment(NUMBER, `**Recorded by the owner** for commit ${sha}\n\n${lines.join('\n')}\n\n${link ? `Review: ${link}\n\n` : ''}[Evidence: workflow run](${run.html_url})`);
}

// Reads changed paths (NUL separated) and refuses any that Claude may not touch.
function checkPaths() {
  const blocked = protectedPaths(readFileSync(0, 'utf8').split('\0').filter(Boolean));
  if (blocked.length) throw new Error(`Claude may not change the controls. A person must change: ${blocked.join(', ')}`);
}

// The story a pull request closes. Only a story written by the owner is trusted.
async function loadStory(pr) {
  const number = /^closes #(\d+)/im.exec(pr.body ?? '')?.[1];
  if (!number) throw new Error('The pull request does not say which story it closes.');
  const story = await gh('GET', `/issues/${number}`);
  if (story.pull_request || story.user.id !== config.ownerId) throw new Error(`#${number} is not a story written by the owner.`);
  return { ...story, criteria: acceptanceCriteria(story.body), fingerprint: storyFingerprint(story) };
}

// Prints the story for the reviewer, with a number on every criterion.
async function printStory() {
  const story = await loadStory(await gh('GET', `/pulls/${process.env.NUMBER}`));
  if (story.fingerprint !== process.env.STORY) throw new Error('The story has changed since this review was started.');
  if (!story.criteria.length) throw new Error('The story has no acceptance criteria.');
  const criteria = story.criteria.map((c) => `${c.id}: ${c.text}`).join('\n');
  console.log(`# Story\n\n${story.title}\n\n${story.body}\n\n# Criteria to answer, each exactly once\n\n${criteria}`);
}

// Runs in the review workflow, in a job without AI. It fails unless the review is a valid approval.
async function checkAutomaticReview() {
  const { NUMBER, SHA: sha, REVIEW_FILE } = process.env;
  let text = '';
  try {
    text = readFileSync(REVIEW_FILE, 'utf8');
  } catch {
    // An absent review is handled below as invalid.
  }
  const pr = await gh('GET', `/pulls/${NUMBER}`);
  const files = await withText(await list(`/pulls/${NUMBER}/files`), pr);
  const story = await loadStory(pr);
  const problems = checkReview(text, sha, story.criteria.map((c) => c.id));
  if (story.fingerprint !== process.env.STORY) problems.push('The story has changed since this review was started.');
  if (pr.head.sha !== sha) problems.push('The pull request has a newer commit.');
  if (!canReviewAutomatically(files, config.automaticFolders, await loadSource(files, pr.head.sha))) problems.push('This change is not allowed to use automatic review.');
  const result = !problems.length ? 'approve' : problems.every((p) => p === NEEDS_INDEPENDENT) ? 'no blocking problem found, but an independent review is needed,' : 'revise';
  const shadow = config.automaticReview !== 'active';
  const quoted = text.slice(0, 20000).replace(/`/g, "'") || '(no review)';
  await comment(
    NUMBER,
    `**Automatic Claude review${shadow ? ' (trial: does not count towards merging)' : ''}:** ${result} for commit ${sha}, story #${story.number} (text ${story.fingerprint.slice(0, 12)})\n\n${problems.map((p) => `- ${p}`).join('\n')}\n\nThis is a first check by the same AI family that writes the code. It is not an independent review.\n\n<details><summary>Full review</summary>\n\n\`\`\`text\n${quoted}\n\`\`\`\n</details>`,
  );
  if (problems.length) throw new Error(problems.join(' '));
}

// The run that asked for this check is still finishing its last job. Its result counts only once it is complete.
async function waitForRun(id) {
  if (!/^\d+$/.test(id)) throw new Error('The run to wait for must be a number.');
  for (let i = 0; i < 60; i++) {
    if ((await gh('GET', `/actions/runs/${id}`)).status === 'completed') return;
    await new Promise((done) => setTimeout(done, Number(process.env.POLL_MS ?? 5000)));
  }
  throw new Error(`Run ${id} did not finish in time.`);
}

async function onEvent() {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH));
  const branch = await defaultBranch();
  if (event.inputs?.after) await waitForRun(event.inputs.after);
  if (event.inputs?.number) return evaluatePr(Number(event.inputs.number), branch);
  const run = event.workflow_run;
  if (!run) return startNextStory(branch);
  const [decision] = parseDecisions(run, { ownerId: config.ownerId, defaultBranch: branch });
  if (decision?.kind === 'scope') return startNextStory(branch);
  if (decision) return evaluatePr(decision.number, branch);
  const review = parseAutomaticReview(run, { defaultBranch: branch, reviewWorkflow: config.reviewWorkflow });
  if (review) return evaluatePr(review.number, branch);
  const pulls = (await list('/pulls?state=open')).filter((p) => p.head.sha === run.head_sha);
  for (const pr of pulls) await evaluatePr(pr.number, branch);
}

const commands = { 'check-decision': checkDecision, 'check-paths': checkPaths, 'check-review': checkAutomaticReview, story: printStory, event: onEvent };
await commands[process.argv[2]]();
