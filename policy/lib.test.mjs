import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { changesArchitecture, classify, classifyFile, evaluate, nextFixStep, parseDecisions, pickNextStory, protectedPaths } from './lib.mjs';

const OWNER = 1;
const SHA = 'abcdef1234567890abcdef1234567890abcdef12';
const ctx = { ownerId: OWNER, defaultBranch: 'main' };
const file = (filename, previous_filename) => ({ filename, previous_filename });
const title = ({ verdict = 'approve', review = true, architecture = false, security = false, scope = false, sha = SHA } = {}) =>
  `decision verdict=${verdict} review=${review} architecture=${architecture} security=${security} production=false scope=${scope} number=7 sha=${sha}`;
const run = (over = {}) => ({
  display_title: title(),
  status: 'completed',
  event: 'workflow_dispatch',
  conclusion: 'success',
  head_branch: 'main',
  actor: { id: OWNER },
  triggering_actor: { id: OWNER },
  run_number: 1,
  html_url: 'u',
  ...over,
});
const decision = (kind, verdict = 'approve', runNumber = 1, sha = SHA, number = 7) => ({ kind, verdict, number, sha, runNumber });

test('classifies files by risk', () => {
  const cases = {
    'README.md': 'routine',
    'sample-app/web/src/styles.css': 'routine',
    'sample-app/web/src/App.tsx': 'normal',
    'sample-app/api/src/main/java/x/UserController.java': 'high',
    'docs/privacy.md': 'high',
    'sample-app/api/src/main/resources/db/migration/V2__x.sql': 'high',
    'sample-app/web/package.json': 'high',
    'sample-app/api/pom.xml': 'high',
    'sample-app/compose.yaml': 'high',
    '.github/workflows/ci.yml': 'critical',
    'policy/lib.mjs': 'critical',
    'CLAUDE.md': 'critical',
    'sample-app/CLAUDE.md': 'critical',
    '.claude/settings.json': 'critical',
    'docs/DELIVERY-PROCESS.md': 'critical',
    'sample-app/.env.local': 'critical',
  };
  for (const [path, risk] of Object.entries(cases)) assert.equal(classifyFile(path), risk, path);
});

test('a pull request takes its highest file risk, including the old name of a renamed file', () => {
  assert.equal(classify([file('README.md'), file('a/App.tsx')]), 'normal');
  assert.equal(classify([file('notes.md', '.github/workflows/ci.yml')]), 'critical');
});

test('an empty or cut-off file list is critical', () => {
  assert.equal(classify([]), 'critical');
  assert.equal(classify(Array.from({ length: 3000 }, () => file('README.md'))), 'critical');
});

test('accepts a decision the owner started', () => {
  assert.deepEqual(parseDecisions(run(), ctx).map((d) => [d.kind, d.verdict, d.sha]), [['independent-review', 'approve', SHA]]);
});

test('one run can hold several decisions', () => {
  const both = run({ display_title: title({ security: true, architecture: true }) });
  assert.deepEqual(parseDecisions(both, ctx).map((d) => d.kind), ['independent-review', 'architecture', 'security-data']);
});

test('rejects decisions that are not provably the owner on the default branch', () => {
  const bad = [
    { actor: { id: 2 } },
    { triggering_actor: { id: 2 } },
    { conclusion: 'failure' },
    { conclusion: 'cancelled' },
    { event: 'push' },
    { head_branch: 'claude/evil' },
    { display_title: `x ${title()}` },
    { display_title: `${title()} sha=${SHA}` },
  ];
  for (const over of bad) assert.deepEqual(parseDecisions(run(over), ctx), [], JSON.stringify(over));
});

test('needs the full commit, and never accepts a shortened one', () => {
  for (const sha of ['-', SHA.slice(0, 7), SHA.slice(0, 39), `${SHA}0`]) {
    assert.deepEqual(parseDecisions(run({ display_title: title({ sha }) }), ctx), [], sha);
  }
});

test('scope is recorded alone and without a commit', () => {
  const scope = { review: false, scope: true, sha: '-' };
  assert.equal(parseDecisions(run({ display_title: title(scope) }), ctx)[0].kind, 'scope');
  assert.deepEqual(parseDecisions(run({ display_title: title({ ...scope, review: true }) }), ctx), []);
  assert.deepEqual(parseDecisions(run({ display_title: title({ ...scope, sha: SHA }) }), ctx), []);
});

test('a commit that shares the first 39 characters does not inherit an approval', () => {
  const pr = { number: 7, files: [file('a/App.tsx')], decisions: [decision('independent-review')] };
  assert.equal(evaluate({ ...pr, sha: SHA }).allowed, true);
  assert.equal(evaluate({ ...pr, sha: `${SHA.slice(0, 39)}3` }).allowed, false);
});

test('a newer decision that is still being recorded blocks the merge', () => {
  for (const [status, verdict] of [['queued', 'revise'], ['in_progress', 'approve']]) {
    const newer = run({ status, conclusion: null, run_number: 2, display_title: title({ verdict }) });
    const decisions = [run(), newer].flatMap((r) => parseDecisions(r, ctx));
    assert.equal(evaluate({ number: 7, sha: SHA, files: [file('a/App.tsx')], decisions }).allowed, false, status);
  }
});

test('a pending gate blocks even when that gate is not required', () => {
  const decisions = [decision('independent-review'), decision('architecture', 'pending', 2)];
  assert.equal(evaluate({ number: 7, sha: SHA, files: [file('a/App.tsx')], decisions }).allowed, false);
});

test('new services and libraries need the architecture gate, version updates do not', () => {
  const pom = (patch) => [{ filename: 'api/pom.xml', patch }];
  const npm = (patch) => [{ filename: 'web/package.json', patch }];
  assert.equal(changesArchitecture([file('sample-app/compose.yaml')]), true);
  assert.equal(changesArchitecture(pom('+<artifactId>spring-kafka</artifactId>')), true);
  assert.equal(changesArchitecture(pom('-<version>1</version>\n+<version>2</version>')), false);
  assert.equal(changesArchitecture(npm('+    "@scope/new-lib": "^1.0.0",')), true);
  assert.equal(changesArchitecture(npm('-    "react": "^19.0.0",\n+    "react": "^20.0.0",')), false);
  assert.equal(changesArchitecture(npm(undefined)), true);
  assert.equal(changesArchitecture([file('a/App.tsx')]), false);
  const compose = { number: 7, sha: SHA, files: [file('compose.yaml')] };
  const decisions = [decision('independent-review'), decision('security-data')];
  assert.deepEqual(evaluate({ ...compose, decisions }).missing, ['architecture']);
});

test('Claude cannot publish a change to any control file', () => {
  const controls = ['.github/workflows/ci.yml', 'policy/lib.mjs', 'CLAUDE.md', 'web/AGENTS.md', '.claude/settings.json', '.mcp.json', 'docs/DELIVERY-PROCESS.md', 'docs/REVIEW-SECURITY-STANDARD.md'];
  assert.deepEqual(protectedPaths([...controls, 'web/src/App.tsx']), controls);
});

test('privileged workflows run only from the default branch', () => {
  for (const name of ['owner-decision', 'policy', 'claude-work']) {
    const text = readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), 'utf8');
    const jobs = text.slice(text.indexOf('\njobs:')).match(/^  [a-z-]+:$/gm);
    const guards = text.match(/^    if: github\.ref == format\('refs\/heads\/\{0\}', github\.event\.repository\.default_branch\)$/gm) ?? [];
    assert.equal(guards.length, jobs.length, name);
    assert.doesNotMatch(text, /pull_request_target/);
  }
});

test('the Claude token is only in a protected environment, in a job that runs no project code', () => {
  const text = readFileSync(new URL('../.github/workflows/claude-work.yml', import.meta.url), 'utf8');
  const [, claudeJob, rest] = text.match(/\n  write-code:([\s\S]*?)\n  format:([\s\S]*)/);
  assert.match(claudeJob, /environment: claude/);
  assert.match(claudeJob, /--restricted/);
  assert.match(claudeJob, /--tools "Read,Edit,Write,Glob,Grep"/);
  assert.doesNotMatch(claudeJob, /Bash|\bmvn\b|npm (ci|run|test)|: write/);
  assert.doesNotMatch(rest, /CLAUDE_CODE_OAUTH_TOKEN/);
});

test('normal change: independent review is enough', () => {
  const pr = { number: 7, sha: SHA, files: [file('a/App.tsx')] };
  assert.equal(evaluate({ ...pr, decisions: [] }).allowed, false);
  assert.equal(evaluate({ ...pr, decisions: [decision('independent-review')] }).allowed, true);
});

test('high-risk change also needs the security-data gate', () => {
  const pr = { number: 7, sha: SHA, files: [file('a/LoginPage.tsx')] };
  const result = evaluate({ ...pr, decisions: [decision('independent-review')] });
  assert.deepEqual([result.allowed, result.missing], [false, ['security-data']]);
  const both = [decision('independent-review'), decision('security-data')];
  assert.equal(evaluate({ ...pr, decisions: both }).allowed, true);
});

test('the newest verdict wins, and any revise blocks', () => {
  const pr = { number: 7, sha: SHA, files: [file('a/App.tsx')] };
  const revised = [decision('independent-review'), decision('independent-review', 'revise', 2)];
  assert.equal(evaluate({ ...pr, decisions: revised }).allowed, false);
  const blocked = [decision('independent-review'), decision('architecture', 'revise')];
  assert.equal(evaluate({ ...pr, decisions: blocked }).allowed, false);
});

test('a decision for another pull request does not count', () => {
  const decisions = [decision('independent-review', 'approve', 1, SHA, 8)];
  assert.equal(evaluate({ number: 7, sha: SHA, files: [file('a/App.tsx')], decisions }).allowed, false);
});

test('fix attempts are limited', () => {
  assert.equal(nextFixStep({ attempts: 1, maxFixAttempts: 2 }), 'fix');
  assert.equal(nextFixStep({ attempts: 2, maxFixAttempts: 2 }), 'stop');
});

test('picks the oldest open story from a trusted author', () => {
  const issue = (number, labels, user = { id: OWNER, login: 'o' }) => ({ number, state: 'open', user, labels: labels.map((name) => ({ name })) });
  const issues = [
    issue(5, ['story']),
    issue(2, ['story'], { id: 99, login: 'stranger' }),
    issue(3, ['story', 'needs-human']),
    issue(4, ['story']),
    issue(1, ['bug']),
  ];
  assert.equal(pickNextStory(issues, [OWNER]).number, 4);
  assert.equal(pickNextStory([], [OWNER]), null);
});
