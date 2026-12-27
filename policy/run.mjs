// Talks to GitHub. It always runs from the default branch, never from a pull request's own code.
import { readFileSync } from 'node:fs';
import { evaluate, nextFixStep, parseDecision, pickNextStory, PR_KINDS } from './lib.mjs';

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
  return runs.map((r) => parseDecision(r, { ownerId: config.ownerId, defaultBranch: branch })).filter(Boolean);
}

async function ciState(sha) {
  const { workflow_runs: runs } = await gh('GET', `/actions/workflows/${config.ciWorkflow}/runs?head_sha=${sha}&per_page=20`);
  const newest = runs.sort((a, b) => b.run_number - a.run_number)[0];
  if (!newest || newest.status !== 'completed') return 'pending';
  return newest.conclusion === 'success' ? 'success' : 'failure';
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
  const newestFirst = decisions.filter((d) => d.kind === 'scope').sort((a, b) => b.runNumber - a.runNumber);
  const milestones = [...new Set(newestFirst.map((d) => d.number))];
  for (const number of milestones) {
    if (newestFirst.find((d) => d.number === number).verdict !== 'approve') continue;
    const story = pickNextStory(await list(`/issues?milestone=${number}&state=open`), [config.ownerId]);
    if (!story) continue;
    await label(story.number, 'in-progress');
    await dispatch(config.workWorkflow, branch, { mode: 'implement', number: String(story.number) });
    return console.log(`Started story #${story.number}`);
  }
  console.log('No approved story is waiting.');
}

async function evaluatePr(number, branch) {
  const pr = await gh('GET', `/pulls/${number}`);
  if (pr.state !== 'open' || pr.base.ref !== branch) return;
  const sha = pr.head.sha;
  const [files, decisions, ci] = await Promise.all([list(`/pulls/${number}/files`), loadDecisions(branch), ciState(sha)]);
  const result = evaluate({ number, sha, files, decisions });
  const waiting = [...result.missing, ...result.rejected.map((k) => `${k} said revise`)].join(', ');
  const description = result.allowed ? `Risk ${result.risk}: all decisions recorded` : `Risk ${result.risk}: waiting for ${waiting}`;
  await gh('POST', `/statuses/${sha}`, {
    state: result.allowed ? 'success' : result.rejected.length ? 'failure' : 'pending',
    context: config.statusContext,
    description: description.slice(0, 140),
  });
  console.log(`#${number} ${sha.slice(0, 7)} | ${description} | CI ${ci}`);

  const byClaude = pr.head.repo?.full_name === repo && pr.head.ref.startsWith('claude/');
  if (byClaude && (ci === 'failure' || result.rejected.length)) {
    return requestFix(pr, ci === 'failure' ? 'checks failed' : 'review said revise', branch);
  }
  if (!byClaude || pr.draft || ci !== 'success' || !result.allowed) return;
  await gh('PUT', `/pulls/${number}/merge`, { sha, merge_method: 'squash' });
  console.log(`Merged #${number}`);
  await dispatch(config.ciWorkflow, branch, {});
  await startNextStory(branch);
}

// Runs inside the owner-decision workflow. Failing here means the decision does not count.
async function checkDecision() {
  const { KIND: kind, VERDICT: verdict, NUMBER, SHA: sha, NOTE: note, ACTOR_ID, RUN_ID } = process.env;
  const run = await gh('GET', `/actions/runs/${RUN_ID}`);
  const branch = await defaultBranch();
  if (Number(ACTOR_ID) !== config.ownerId || run.triggering_actor.id !== config.ownerId) throw new Error('Only the owner can record a decision.');
  if (!parseDecision({ ...run, conclusion: 'success' }, { ownerId: config.ownerId, defaultBranch: branch })) {
    throw new Error('Check the inputs: number must be digits, and sha must be 7 to 40 lowercase hex characters (or - for scope).');
  }
  if (!PR_KINDS.includes(kind)) return console.log(`${kind} ${verdict} recorded for milestone ${NUMBER}`);
  const pr = await gh('GET', `/pulls/${NUMBER}`);
  if (!pr.head.sha.startsWith(sha)) throw new Error(`PR #${NUMBER} is now at ${pr.head.sha}. Review that commit first.`);
  await comment(NUMBER, `**Decision recorded:** ${kind} → **${verdict}** for commit ${pr.head.sha}\n\n${note || 'No note.'}\n\n[Evidence: workflow run](${run.html_url})`);
}

async function onEvent() {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH));
  const branch = await defaultBranch();
  if (event.pull_request) return evaluatePr(event.pull_request.number, branch);
  if (event.inputs?.number) return evaluatePr(Number(event.inputs.number), branch);
  const run = event.workflow_run;
  if (!run) return startNextStory(branch);
  const decision = parseDecision(run, { ownerId: config.ownerId, defaultBranch: branch });
  if (decision?.kind === 'scope') return startNextStory(branch);
  if (decision) return evaluatePr(decision.number, branch);
  const pulls = (await list('/pulls?state=open')).filter((p) => p.head.sha === run.head_sha);
  for (const pr of pulls) await evaluatePr(pr.number, branch);
}

const commands = { 'check-decision': checkDecision, event: onEvent };
await commands[process.argv[2]]();
