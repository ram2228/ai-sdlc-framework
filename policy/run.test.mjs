// Runs the real policy script against a fake GitHub, to test when it merges and when it does not.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { scopeFingerprint, storyFingerprint } from './lib.mjs';

const SHA = 'a'.repeat(40);
const OWNER = JSON.parse(readFileSync(new URL('./config.json', import.meta.url))).ownerId;
const milestone = { number: 1, state: 'open', title: 'M', description: 'Goal' };
const second = { number: 2, state: 'open', title: 'M2', description: 'Goal' };
const stories = {
  3: { number: 3, title: 'Small', body: '### Acceptance criteria\n- One', user: { id: OWNER }, state: 'open', labels: [{ name: 'story' }], milestone },
  9: { number: 9, title: 'Other', body: '### Acceptance criteria\n- Two', user: { id: OWNER } },
};

const decisionRun = (over = {}) => ({
  display_title: `decision verdict=revise review=true architecture=false security=false production=false scope=false number=7 sha=${SHA}`,
  event: 'workflow_dispatch', head_branch: 'main', status: 'completed', conclusion: 'success', run_number: 5, actor: { id: OWNER }, triggering_actor: { id: OWNER }, ...over,
});
// A decision about the scope of a milestone.
const scopeRun = (verdict, over = {}, about = milestone) =>
  decisionRun({ display_title: `decision verdict=${verdict} review=false architecture=false security=false production=false scope=true number=${about.number} sha=${scopeFingerprint(about)}`, run_number: 1, ...over });

// change(github, look) may edit the fake data. look = how often the pull request has been loaded.
// during(github, look, path) runs before every read is answered, to change data in the middle of a look.
// The name GitHub gives to a file: a hash of its content.
const blobHash = (text) => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex');

async function runPolicy({ mode = 'active', folders = ['web/src/'], change = () => {}, during = () => {}, mayFail = false, after, command = 'event', vars = {} } = {}) {
  const github = {
    pr: {
      number: 7, state: 'open', draft: false, body: 'Closes #3', labels: [], base: { ref: 'main', sha: 'b'.repeat(40) },
      head: { sha: SHA, ref: 'claude/story-3', repo: { full_name: 'o/r' } },
    },
    stories: structuredClone(stories),
    milestone,
    files: [{ filename: 'web/src/App.tsx', status: 'modified', patch: '+x', changes: 1 }],
    text: 'export const x = 1;',
    sha: undefined, // the hash GitHub lists for the file; by default the right one
    decisions: [scopeRun('approve')],
    ci: 'success',
    rules: 'd'.repeat(40), // the newest commit on main
    others: {}, // other files in the repository, with their text
    reviews: [1, 2].map((run_number) => ({
      display_title: `claude review number=7 sha=${SHA} story=${storyFingerprint(stories[3])}`, path: '.github/workflows/claude-review.yml',
      event: 'workflow_dispatch', head_branch: 'main', status: 'completed', conclusion: 'success', run_number, run_attempt: 1, head_sha: 'd'.repeat(40),
    })),
  };
  let looks = 0;
  const writes = [];
  let error = null;
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname.replace('/repos/o/r', '');
    let body = '';
    req.on('data', (chunk) => (body += chunk)).on('end', () => {
      const send = (data) => res.setHeader('content-type', 'application/json').end(JSON.stringify(data));
      if (req.method !== 'GET') {
        if (path === github.refuse) return res.writeHead(500).end('refused');
        writes.push({ call: `${req.method} ${path}`, body: body && JSON.parse(body) });
        return send({});
      }
      if (path === '/pulls/7') change(github, ++looks);
      during(github, looks, path);
      const runs = (list) => send({ workflow_runs: list });
      if (path === '') return send({ default_branch: 'main' });
      if (path === '/pulls/7') return send(github.pr);
      if (path === '/pulls/7/files') return send(github.files.map((f) => ({ sha: github.sha ?? blobHash(github.text), ...f })));
      if (path === '/commits/main') return send({ sha: github.rules });
      const text = github.others[path.replace('/contents/', '')];
      if (text) return send({ content: Buffer.from(text).toString('base64') });
      if (path.startsWith('/git/trees/')) return send(github.tree ?? { truncated: false, tree: Object.entries(github.others).map(([name, content]) => ({ path: name, type: 'blob', mode: '100644', sha: blobHash(content) })) });
      if (path.startsWith('/contents/')) return github.noText ? res.writeHead(500).end('broken') : send(github.contents ?? { content: Buffer.from(github.text).toString('base64') });
      if (path.startsWith('/compare/')) return send({ merge_base_commit: { sha: 'b'.repeat(40) } });
      if (/^\/commits\/\w+\/status$/.test(path)) return send({ statuses: github.statuses ?? [] });
      if (path === '/actions/runs/77') return send(github.thisRun);
      if (path === '/actions/runs/99/jobs') return send({ jobs: github.jobs });
      if (path === '/actions/runs/55') return send({ status: github.waits-- > 0 ? 'in_progress' : 'completed' });
      if (path.includes('owner-decision.yml')) return runs(github.decisions);
      if (path.includes('claude-review.yml')) return runs(github.reviews);
      if (path.includes('/ci.yml/')) return runs(github.ciRuns ?? [{ run_number: 1, status: 'completed', conclusion: github.ci }]);
      if (path === '/milestones/1') return send(github.milestone);
      if (path === '/issues') return send(github.backlog ?? []);
      if (path.startsWith('/issues/') && !path.endsWith('/comments')) return send(github.stories[path.split('/')[2]]);
      return send(path.includes('/runs') ? { workflow_runs: [] } : []);
    });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const dir = mkdtempSync(join(tmpdir(), 'policy-'));
  try {
    cpSync(fileURLToPath(new URL('.', import.meta.url)), dir, { recursive: true });
    const config = JSON.parse(readFileSync(join(dir, 'config.json')));
    writeFileSync(join(dir, 'config.json'), JSON.stringify({ ...config, automaticReview: mode, automaticFolders: folders }));
    writeFileSync(join(dir, 'event.json'), JSON.stringify({ inputs: { number: '7', after } }));
    const env = { ...process.env, GITHUB_REPOSITORY: 'o/r', GITHUB_TOKEN: 'fake', GITHUB_API_URL: `http://127.0.0.1:${server.address().port}`, GITHUB_EVENT_PATH: join(dir, 'event.json'), POLL_MS: '1', ...vars };
    await new Promise((done, fail) => execFile(process.execPath, [join(dir, 'run.mjs'), command], { env }, (e, out, err) => { error = e && err; return e && !mayFail ? fail(new Error(err)) : done(); }));
  } finally {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
  return { writes, error, merge: writes.find((w) => w.call === 'PUT /pulls/7/merge') };
}

test('active mode merges exactly the reviewed commit', async () => {
  assert.deepEqual((await runPolicy()).merge.body, { sha: SHA, merge_method: 'squash' });
});

test('active mode does not merge if the full text is missing, cut off or from another version', async () => {
  for (const change of [
    (g) => (g.noText = true), (g) => (g.contents = {}), (g) => (g.contents = { content: '', encoding: 'none' }), (g) => (g.sha = 'c'.repeat(40)),
    (g) => (g.contents = { content: Buffer.from(g.text.slice(0, -3)).toString('base64') }),
  ]) assert.equal((await runPolicy({ change })).merge, undefined, String(change));
});

test('active mode does not merge a change outside the listed folders', async () => {
  for (const folders of [['web/other/'], [], null]) assert.equal((await runPolicy({ folders })).merge, undefined);
});

test('active mode does not merge a large change, or one in a file about dates', async () => {
  assert.equal((await runPolicy({ change: (g) => (g.files[0].changes = 101) })).merge, undefined);
  assert.equal((await runPolicy({ change: (g) => (g.text = 'const dueDate = 1;') })).merge, undefined);
});

test('after a merge the story is closed', async () => {
  const { writes } = await runPolicy();
  const calls = writes.map((w) => w.call);
  assert.deepEqual(writes.find((w) => w.call === 'PATCH /issues/3')?.body, { state: 'closed', state_reason: 'completed' });
  assert.ok(calls.indexOf('PATCH /issues/3') > calls.indexOf('PUT /pulls/7/merge'));
});

// The owner approved this pull request and the scope, and story 12 is waiting to be started.
const nextStoryWaiting = (g) => {
  const title = decisionRun().display_title.replace('verdict=revise', 'verdict=approve');
  g.decisions = [decisionRun({ display_title: title }), scopeRun('approve', { run_number: 6 })];
  g.backlog = [{ number: 12, state: 'open', title: 'Next', body: '', user: { id: OWNER }, labels: [{ name: 'story' }] }];
};

test('the next story starts only while the milestone is open and says what the owner approved', async () => {
  const cases = {
    'as approved': [() => {}, ['12']],
    'new goal': [(g) => { g.milestone = { ...milestone, description: 'More' }; }, []],
    closed: [(g) => { g.milestone = { ...milestone, state: 'closed' }; }, []],
    withdrawn: [(g) => { g.decisions.push(scopeRun('revise', { run_number: 7 })); }, []],
  };
  for (const [name, [change, started]] of Object.entries(cases)) {
    const { writes } = await runPolicy({ mode: 'off', change: (g) => { nextStoryWaiting(g); change(g); } });
    assert.deepEqual(startedStories(writes), started, name);
  }
});
const startedStories = (writes) => writes.filter((w) => w.call === 'POST /actions/workflows/claude-work.yml/dispatches').map((w) => w.body.inputs.number);

test('the next story starts only after the finished one is closed', async () => {
  const { writes } = await runPolicy({ mode: 'off', change: nextStoryWaiting });
  const calls = writes.map((w) => w.call);
  assert.deepEqual(startedStories(writes), ['12']);
  assert.ok(calls.indexOf('PATCH /issues/3') < calls.indexOf('POST /actions/workflows/claude-work.yml/dispatches'));
});

test('no other story starts, and the run fails, when the finished story cannot be closed', async () => {
  const problems = {
    'story cannot be loaded': (g) => { delete g.stories[3]; },
    'story written by someone else': (g) => { g.stories[3].user.id = 666; },
    'no story linked': (g) => { g.pr.body = ''; },
    'closing is refused': (g) => { g.refuse = '/issues/3'; },
  };
  for (const [name, apply] of Object.entries(problems)) {
    const { writes, merge, error } = await runPolicy({ mode: 'off', mayFail: true, change: (g) => { nextStoryWaiting(g); apply(g); } });
    assert.ok(merge, name);
    assert.ok(error, name);
    assert.deepEqual(startedStories(writes), [], name);
  }
});

test('a run that GitHub held back is neither a failure nor a success', async () => {
  const held = { run_number: 2, status: 'completed', conclusion: 'action_required' };
  const cases = {
    'real run passed': [{ run_number: 1, status: 'completed', conclusion: 'success' }, true, 0],
    'real run still going': [{ run_number: 1, status: 'in_progress', conclusion: null }, false, 0],
    'no real run': [null, false, 0],
    'real run failed': [{ run_number: 1, status: 'completed', conclusion: 'failure' }, false, 1],
  };
  for (const [name, [real, merged, fixes]] of Object.entries(cases)) {
    const { writes, merge } = await runPolicy({ change: (g) => { g.ciRuns = [held, real].filter(Boolean); } });
    assert.equal(Boolean(merge), merged, name);
    assert.equal(writes.filter((w) => w.body?.inputs?.mode === 'fix').length, fixes, name);
  }
});

test('waits for the run that asked before judging', async () => {
  // The checks count as finished only when run 55 has been seen as completed.
  const slow = (waits) => ({ after: '55', during: (g, look, path) => {
    if (look === 0 && path === '') g.waits = waits;
    g.ciRuns = [{ run_number: 1, status: g.waits < 0 ? 'completed' : 'in_progress', conclusion: g.waits < 0 ? 'success' : null }];
  } });
  assert.ok((await runPolicy(slow(3))).merge);
  const stuck = await runPolicy({ ...slow(1000), mayFail: true });
  assert.ok(stuck.error);
  assert.equal(stuck.merge, undefined);
  assert.ok((await runPolicy({ after: '1; rm', mayFail: true })).error);
});

const config = JSON.parse(readFileSync(new URL('./config.json', import.meta.url)));

test('every required check is a job in the CI workflow', () => {
  const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  for (const name of config.requiredChecks) assert.ok(ci.includes(`    name: ${name}\n`), name);
});

const ciRun = { id: 99, run_number: 1, event: 'workflow_dispatch', status: 'completed', conclusion: 'success', head_sha: SHA };
const passedJobs = config.requiredChecks.map((name) => ({ name, head_sha: SHA, conclusion: 'success' }));

// The states reported for the required checks, in order. before = the statuses that are already on the commit.
async function reportedStates({ run = {}, jobs = passedJobs, before = [] } = {}) {
  const change = (g) => Object.assign(g, { ciRuns: run && [{ ...ciRun, ...run }], jobs, statuses: before });
  const { writes } = await runPolicy({ mode: 'shadow', change });
  const reports = writes.filter((w) => w.call === `POST /statuses/${SHA}` && w.body.context !== config.statusContext);
  assert.deepEqual(reports.map((w) => w.body.context), reports.length ? config.requiredChecks : []);
  return reports.map((w) => w.body.state);
}
const all = (state) => config.requiredChecks.map(() => state);

test('repeats the real result of every required check in a run that a workflow started', async () => {
  assert.deepEqual(await reportedStates(), all('success'));
  assert.deepEqual(await reportedStates({ run: { status: 'in_progress', conclusion: null } }), all('pending'));
  // A check that is missing, skipped, failed or from another commit is never reported as passed.
  const [first, second, third, fourth] = passedJobs;
  const jobs = [first, { ...second, conclusion: 'skipped' }, { ...third, conclusion: 'failure' }, { ...fourth, head_sha: 'c'.repeat(40) }];
  assert.deepEqual(await reportedStates({ jobs }), ['success', 'failure', 'failure', 'failure', 'failure']);
});

test('reports nothing for an ordinary pull request run, because GitHub counts that itself', async () => {
  for (const conclusion of ['success', 'failure']) assert.deepEqual(await reportedStates({ run: { event: 'pull_request', conclusion } }), []);
});

test('an old success never outlives a newer run', async () => {
  const before = config.requiredChecks.map((context) => ({ context, state: 'success' }));
  const failed = passedJobs.map((j) => ({ ...j, conclusion: 'failure' }));
  for (const event of ['workflow_dispatch', 'pull_request']) {
    assert.deepEqual(await reportedStates({ before, run: { event, status: 'in_progress', conclusion: null } }), all('pending'), event);
    assert.deepEqual(await reportedStates({ before, run: { event, conclusion: 'failure' }, jobs: failed }), all('failure'), event);
    assert.deepEqual(await reportedStates({ before, run: { event } }), all('success'), event);
  }
  assert.deepEqual(await reportedStates({ before, run: { conclusion: 'action_required' } }), all('pending'), 'only a held-back run');
});

test('a decision counts only when the owner typed the verdict and the number', async () => {
  const approve = decisionRun().display_title.replace('verdict=revise', 'verdict=approve');
  const scope = scopeRun('approve').display_title;
  const record = async (title, vars) => {
    const thisRun = decisionRun({ display_title: title, status: 'in_progress', conclusion: null });
    const { writes, error } = await runPolicy({
      command: 'check-decision', mayFail: true, change: () => {}, during: (g) => { g.thisRun = thisRun; },
      vars: { RUN_ID: '77', SHA, REVIEW_LINK: 'https://chatgpt.com/c/1', ...vars },
    });
    return { recorded: !error, comments: writes.length, error };
  };
  for (const CONFIRM of ['APPROVE 7', ' approve  7 ']) assert.deepEqual(await record(approve, { NUMBER: '7', CONFIRM }), { recorded: true, comments: 1, error: null }, CONFIRM);
  for (const CONFIRM of [undefined, '', '7', 'APPROVE', 'APPROVE 8', 'APPROVE 77', 'REVISE 7', 'yes']) {
    const { recorded, comments } = await record(approve, { NUMBER: '7', CONFIRM });
    assert.deepEqual({ recorded, comments }, { recorded: false, comments: 0 }, String(CONFIRM));
  }
  assert.equal((await record(approve.replace('verdict=approve', 'verdict=revise'), { NUMBER: '7', CONFIRM: 'REVISE 7' })).recorded, true);
  assert.equal((await record(scope, { NUMBER: '1', CONFIRM: 'APPROVE 1' })).recorded, true);
  assert.equal((await record(scope, { NUMBER: '1', CONFIRM: '' })).recorded, false);
  // An approval without the right code is refused, and the message gives the code.
  for (const sha of ['-', SHA]) {
    const { recorded, error } = await record(scope.replace(/sha=.*/, `sha=${sha}`), { NUMBER: '1', CONFIRM: 'APPROVE 1' });
    assert.equal(recorded, false);
    assert.ok(error.includes(scopeFingerprint(milestone)));
  }
  const revise = scopeRun('revise').display_title.replace(/sha=.*/, 'sha=-');
  assert.equal((await record(revise, { NUMBER: '1', CONFIRM: 'REVISE 1' })).recorded, true, 'scope can be withdrawn without the code');
});

test('nothing is closed without a merge', async () => {
  const { writes } = await runPolicy({ mode: 'shadow' });
  assert.equal(writes.some((w) => w.call.startsWith('PATCH')), false);
});

test('trial and off mode never merge on an automatic review', async () => {
  for (const mode of ['shadow', 'off']) assert.equal((await runPolicy({ mode })).merge, undefined, mode);
});

test('without an approved scope two approvals do not merge, and the owner is asked', async () => {
  const cases = { 'no milestone': (g) => { g.stories[3].milestone = null; }, 'scope not approved': (g) => { g.decisions = []; }, 'ordinary issue': (g) => { g.stories[3].labels = []; }, 'closed story': (g) => { g.stories[3].state = 'closed'; } };
  for (const [name, change] of Object.entries(cases)) {
    const { writes, merge } = await runPolicy({ change });
    assert.equal(merge, undefined, name);
    assert.ok(writes.some((w) => w.call === 'POST /issues/7/comments' && w.body.body.includes('independent-review')), name);
  }
});

// Everything a merge depends on. Each one must stop the merge when it changes at the last moment.
const changes = {
  'linked to another story': (g) => { g.pr.body = 'Closes #9'; },
  'no story linked': (g) => { g.pr.body = ''; },
  'story text edited': (g) => { g.stories[3].body += '\n- One more'; },
  'new commit': (g) => { g.pr.head.sha = 'c'.repeat(40); },
  'turned into a draft': (g) => { g.pr.draft = true; },
  'pull request closed': (g) => { g.pr.state = 'closed'; },
  'other target branch': (g) => { g.pr.base.ref = 'other'; },
  'main moved on': (g) => { g.pr.base.sha = 'd'.repeat(40); },
  'risky file added': (g) => { g.files.push({ filename: 'src/login.ts', status: 'added', patch: '+x', changes: 1 }); },
  'harmless file changed': (g) => { g.files[0].patch = '+y'; },
  'a review was run again': (g) => { g.reviews[0].run_attempt = 2; },
  'a third review started': (g) => { g.reviews.push({ ...g.reviews[0], run_number: 3, status: 'in_progress', conclusion: null }); },
  'the rules changed': (g) => { g.rules = 'e'.repeat(40); },
  'checks started failing': (g) => { g.ci = 'failure'; },
  'scope withdrawn': (g) => { g.decisions.push(scopeRun('revise', { run_number: 6 })); },
  'story taken out of the milestone': (g) => { g.stories[3].milestone = null; },
  'story moved to a milestone that is not approved': (g) => { g.stories[3].milestone = second; },
  'story moved to another approved milestone': (g) => { g.stories[3].milestone = second; g.decisions.push(scopeRun('approve', { run_number: 6 }, second)); },
  'goal of the milestone changed': (g) => { g.stories[3].milestone = { ...milestone, description: 'More' }; },
  'milestone closed': (g) => { g.stories[3].milestone = { ...milestone, state: 'closed' }; },
  'story closed': (g) => { g.stories[3].state = 'closed'; },
  'story label removed': (g) => { g.stories[3].labels = []; },
  'owner said revise': (g) => { g.decisions.push(decisionRun()); },
  'owner is deciding': (g) => { g.decisions.push(decisionRun({ status: 'in_progress', conclusion: null })); },
  'newer review said revise': (g) => { g.reviews.push({ ...g.reviews[0], run_number: 3, conclusion: 'failure' }); },
};

// Applies every change at the moment that when(look, path) names, and expects no merge.
async function expectNoMerge(when) {
  await Promise.all(
    Object.entries(changes).map(async ([name, apply]) => {
      let changed = false;
      const during = (g, look, path) => {
        if (changed || !when(look, path)) return;
        changed = true;
        apply(g);
      };
      const { merge } = await runPolicy({ during });
      assert.ok(changed, `${name}: the change was never made`);
      assert.equal(merge, undefined, name);
    }),
  );
}

test('a change after the first look stops the merge', () => expectNoMerge((look, path) => look === 2 && path === '/pulls/7'));

test('a change while the second look is reading stops the merge', () => expectNoMerge((look, path) => look === 2 && path === '/issues/3'));

test('a change after the second look has read everything stops the merge', () => expectNoMerge((look, path) => look === 3 && path === '/pulls/7'));

test('a decision about another pull request does not stop the merge', async () => {
  const other = decisionRun({ display_title: decisionRun().display_title.replace('number=7', 'number=8') });
  const { merge } = await runPolicy({ change: (g, look) => look === 3 && g.decisions.push(other) });
  assert.ok(merge);
});

test('starts one review for an eligible change, tied to its commit and story', async () => {
  const { writes, merge } = await runPolicy({ mode: 'shadow', change: (g) => (g.reviews = []) });
  const started = writes.filter((w) => w.call === 'POST /actions/workflows/claude-review.yml/dispatches');
  assert.deepEqual(started.map((w) => w.body.inputs), [{ number: '7', sha: SHA, story: storyFingerprint(stories[3]) }]);
  assert.equal(merge, undefined);
});

test('a pull request from a fork is neither reviewed automatically nor merged', async () => {
  const { writes, merge } = await runPolicy({ change: (g) => { g.pr.head.repo.full_name = 'x/r'; g.reviews = []; } });
  assert.equal(writes.some((w) => w.call.includes('claude-review')), false);
  assert.equal(merge, undefined);
});

const startedReviews = (writes) => writes.filter((w) => w.call === 'POST /actions/workflows/claude-review.yml/dispatches').length;

test('one approval starts the second review, and only two approvals merge', async () => {
  const cases = {
    'no review yet': [(g) => { g.reviews = []; }, 1, false],
    'one approval': [(g) => { g.reviews.pop(); }, 1, false],
    'two approvals': [() => {}, 0, true],
    'first said revise': [(g) => { g.reviews = [{ ...g.reviews[0], conclusion: 'failure' }]; }, 0, false],
    'second said revise': [(g) => { g.reviews[1].conclusion = 'failure'; }, 0, false],
    'second was cancelled': [(g) => { g.reviews[1].conclusion = 'cancelled'; }, 0, false],
    'second still going': [(g) => { Object.assign(g.reviews[1], { status: 'in_progress', conclusion: null }); }, 0, false],
    'revise, run again until it approved': [(g) => { g.reviews[1].run_attempt = 2; }, 0, false],
    'second used older rules': [(g) => { g.reviews[1].head_sha = 'c'.repeat(40); }, 1, false],
    'second is for another commit': [(g) => { g.reviews[1].display_title = g.reviews[1].display_title.replace(SHA, 'c'.repeat(40)); }, 1, false],
    'second is for another story text': [(g) => { g.reviews[1].display_title = g.reviews[1].display_title.replace(/story=.*/, `story=${'0'.repeat(64)}`); }, 1, false],
  };
  await Promise.all(Object.entries(cases).map(async ([name, [change, started, merged]]) => {
    const { writes, merge } = await runPolicy({ change: (g, look) => look === 1 && change(g) });
    assert.equal(startedReviews(writes), started, name);
    assert.equal(Boolean(merge), merged, name);
  }));
});

test('a change qualifies only if every file it uses can be read and is harmless', async () => {
  const uses = (others, more = () => {}) => (g) => { g.text = "import { Row } from './Row';"; g.others = others; more(g); };
  const row = { 'web/src/Row.tsx': "export * from './Cell';" };
  const good = { ...row, 'web/src/Cell.tsx': 'export const Cell = 1;' };
  const entry = (path, over) => ({ path, type: 'blob', mode: '100644', sha: blobHash(good[path]), ...over });
  const tree = (over, truncated = false) => (g) => { g.tree = { truncated, tree: [entry('web/src/Row.tsx'), entry('web/src/Cell.tsx', over)] }; };
  const cases = {
    'all harmless': [uses(good), true],
    'same, with a full list of files': [uses(good, tree({})), true],
    'missing file': [uses(row), false],
    'risky file behind another one': [uses({ ...row, 'web/src/Cell.tsx': 'localStorage.x' }), false],
    'text is not the listed file': [uses(good, tree({ sha: 'c'.repeat(40) })), false],
    'a link in place of a file': [uses(good, tree({ mode: '120000' })), false],
    'cut-off list of files': [uses(good, tree({}, true)), false],
    'more files than are read, with a risky one at the end': [(g) => {
      g.text = Array.from({ length: 49 }, (_, i) => `import './Part${i}';`).join('\n');
      g.others = Object.fromEntries(Array.from({ length: 121 }, (_, i) => [`web/src/Part${i}.tsx`, i < 48 ? 'x' : i < 120 ? `import './Part${i + 1}';` : 'localStorage.x']));
    }, false],
    'broken answer': [uses(good, (g) => { g.tree = {}; }), false],
  };
  await Promise.all(Object.entries(cases).map(async ([name, [change, merged]]) => assert.equal(Boolean((await runPolicy({ change })).merge), merged, name)));
});
