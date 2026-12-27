import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classify, classifyFile, evaluate, latestVerdict, nextFixStep, parseDecision, pickNextStory } from './lib.mjs';

const OWNER = 1;
const SHA = 'abcdef1234567890abcdef1234567890abcdef12';
const ctx = { ownerId: OWNER, defaultBranch: 'main' };
const file = (filename, previous_filename) => ({ filename, previous_filename });
const run = (over = {}) => ({
  display_title: `decision kind=independent-review verdict=approve number=7 sha=${SHA}`,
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
  assert.equal(parseDecision(run(), ctx).verdict, 'approve');
});

test('rejects decisions that are not provably the owner', () => {
  const bad = [
    { actor: { id: 2 } },
    { triggering_actor: { id: 2 } },
    { conclusion: 'failure' },
    { conclusion: null },
    { event: 'push' },
    { head_branch: 'claude/evil' },
    { display_title: `x decision kind=scope verdict=approve number=7 sha=-` },
    { display_title: `decision kind=scope verdict=approve number=7 sha=- sha=${SHA}` },
  ];
  for (const over of bad) assert.equal(parseDecision(run(over), ctx), null, JSON.stringify(over));
});

test('a new commit needs a new decision', () => {
  const query = { kind: 'independent-review', number: 7, sha: 'f'.repeat(40) };
  assert.equal(latestVerdict([decision('independent-review')], query), null);
});

test('a decision without a commit never approves a pull request', () => {
  const query = { kind: 'independent-review', number: 7, sha: SHA };
  assert.equal(latestVerdict([decision('independent-review', 'approve', 1, '-')], query), null);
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
