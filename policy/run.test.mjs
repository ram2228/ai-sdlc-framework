// Runs the real policy script against a fake GitHub, to test when it merges and when it does not.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { storyFingerprint } from './lib.mjs';

const SHA = 'a'.repeat(40);
const OWNER = JSON.parse(readFileSync(new URL('./config.json', import.meta.url))).ownerId;
const stories = {
  3: { number: 3, title: 'Small', body: '### Acceptance criteria\n- One', user: { id: OWNER } },
  9: { number: 9, title: 'Other', body: '### Acceptance criteria\n- Two', user: { id: OWNER } },
};

// change(github, look) may edit the fake data. look = how often the pull request has been loaded.
// during(github, look, path) runs before every read is answered, to change data in the middle of a look.
async function runPolicy({ mode = 'active', change = () => {}, during = () => {} } = {}) {
  const github = {
    pr: {
      number: 7, state: 'open', draft: false, body: 'Closes #3', labels: [], base: { ref: 'main', sha: 'b'.repeat(40) },
      head: { sha: SHA, ref: 'claude/story-3', repo: { full_name: 'o/r' } },
    },
    stories: structuredClone(stories),
    files: [{ filename: 'web/src/App.tsx', status: 'modified', patch: '+x' }],
    decisions: [],
    ci: 'success',
    reviews: [{
      display_title: `claude review number=7 sha=${SHA} story=${storyFingerprint(stories[3])}`, path: '.github/workflows/claude-review.yml',
      event: 'workflow_dispatch', head_branch: 'main', status: 'completed', conclusion: 'success', run_number: 1,
    }],
  };
  let looks = 0;
  const writes = [];
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname.replace('/repos/o/r', '');
    let body = '';
    req.on('data', (chunk) => (body += chunk)).on('end', () => {
      const send = (data) => res.setHeader('content-type', 'application/json').end(JSON.stringify(data));
      if (req.method !== 'GET') {
        writes.push({ call: `${req.method} ${path}`, body: body && JSON.parse(body) });
        return send({});
      }
      if (path === '/pulls/7') change(github, ++looks);
      during(github, looks, path);
      const runs = (list) => send({ workflow_runs: list });
      if (path === '') return send({ default_branch: 'main' });
      if (path === '/pulls/7') return send(github.pr);
      if (path === '/pulls/7/files') return send(github.files);
      if (path.startsWith('/compare/')) return send({ merge_base_commit: { sha: 'b'.repeat(40) } });
      if (path.includes('owner-decision.yml')) return runs(github.decisions);
      if (path.includes('claude-review.yml')) return runs(github.reviews);
      if (path.includes('/ci.yml/')) return runs([{ run_number: 1, status: 'completed', conclusion: github.ci }]);
      if (path.startsWith('/issues/') && !path.endsWith('/comments')) return send(github.stories[path.split('/')[2]]);
      return send(path.includes('/runs') ? { workflow_runs: [] } : []);
    });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const dir = mkdtempSync(join(tmpdir(), 'policy-'));
  try {
    cpSync(fileURLToPath(new URL('.', import.meta.url)), dir, { recursive: true });
    const config = JSON.parse(readFileSync(join(dir, 'config.json')));
    writeFileSync(join(dir, 'config.json'), JSON.stringify({ ...config, automaticReview: mode }));
    writeFileSync(join(dir, 'event.json'), JSON.stringify({ inputs: { number: '7' } }));
    const env = { ...process.env, GITHUB_REPOSITORY: 'o/r', GITHUB_TOKEN: 'fake', GITHUB_API_URL: `http://127.0.0.1:${server.address().port}`, GITHUB_EVENT_PATH: join(dir, 'event.json') };
    await new Promise((done, fail) => execFile(process.execPath, [join(dir, 'run.mjs'), 'event'], { env }, (e, out, err) => (e ? fail(new Error(err)) : done())));
  } finally {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
  return { writes, merge: writes.find((w) => w.call === 'PUT /pulls/7/merge') };
}

const decisionRun = (over = {}) => ({
  display_title: `decision verdict=revise review=true architecture=false security=false production=false scope=false number=7 sha=${SHA}`,
  event: 'workflow_dispatch', head_branch: 'main', status: 'completed', conclusion: 'success', run_number: 5, actor: { id: OWNER }, triggering_actor: { id: OWNER }, ...over,
});

test('active mode merges exactly the reviewed commit', async () => {
  assert.deepEqual((await runPolicy()).merge.body, { sha: SHA, merge_method: 'squash' });
});

test('after a merge the story is closed', async () => {
  const { writes } = await runPolicy();
  const calls = writes.map((w) => w.call);
  assert.deepEqual(writes.find((w) => w.call === 'PATCH /issues/3')?.body, { state: 'closed', state_reason: 'completed' });
  assert.ok(calls.indexOf('PATCH /issues/3') > calls.indexOf('PUT /pulls/7/merge'));
});

test('nothing is closed without a merge', async () => {
  const { writes } = await runPolicy({ mode: 'shadow' });
  assert.equal(writes.some((w) => w.call.startsWith('PATCH')), false);
});

test('trial and off mode never merge on an automatic review', async () => {
  for (const mode of ['shadow', 'off']) assert.equal((await runPolicy({ mode })).merge, undefined, mode);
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
  'risky file added': (g) => { g.files.push({ filename: 'src/login.ts', status: 'added', patch: '+x' }); },
  'harmless file changed': (g) => { g.files[0].patch = '+y'; },
  'checks started failing': (g) => { g.ci = 'failure'; },
  'owner said revise': (g) => { g.decisions.push(decisionRun()); },
  'owner is deciding': (g) => { g.decisions.push(decisionRun({ status: 'in_progress', conclusion: null })); },
  'newer review said revise': (g) => { g.reviews.push({ ...g.reviews[0], run_number: 2, conclusion: 'failure' }); },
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
