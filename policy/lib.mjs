// Pure decision logic: no network access, so every rule here is unit tested.

export const RISKS = ['routine', 'normal', 'high', 'critical'];

// A file takes the highest risk of every rule it matches.
const RULES = [
  // Critical: the controls themselves, and anything that may hold a secret.
  ['critical', /^\.github\//],
  ['critical', /^policy\//],
  ['critical', /^(.*\/)?(CLAUDE(\.local)?|AGENTS)\.md$/i],
  ['critical', /^(.*\/)?(\.claude\/|\.mcp\.json$)/],
  ['critical', /^docs\/(DELIVERY-PROCESS|REVIEW-SECURITY-STANDARD)\.md$/],
  ['critical', /(^|\/)(\.env|\.gitleaks|\.trivyignore|\.npmrc)/],
  // High: identity, personal data, schema, dependencies and runtime set-up.
  ['high', /(auth|login|session|password|permission|role|privacy|consent|token|credential|secur|account|user|profile|upload)/i],
  ['high', /(^|\/)migrations?\/|\.sql$/i],
  ['high', /(^|\/)(ai|prompts?)\//i],
  ['high', /(^|\/)(pom\.xml|package(-lock)?\.json|requirements.*\.txt)$/],
  ['high', /(^|\/)(Dockerfile[^/]*|compose[^/]*\.ya?ml|nginx[^/]*\.conf|application[^/]*\.(ya?ml|properties))$/],
];
const ROUTINE = /\.(md|css)$/i;

export function classifyFile(path) {
  let risk = ROUTINE.test(path) ? 'routine' : 'normal';
  for (const [level, pattern] of RULES) {
    if (pattern.test(path) && RISKS.indexOf(level) > RISKS.indexOf(risk)) risk = level;
  }
  return risk;
}

export function classify(files) {
  // GitHub lists at most 3000 files; an empty or cut-off list is not proof of low risk.
  if (files.length === 0 || files.length >= 3000) return 'critical';
  return files
    .flatMap((f) => [f.filename, f.previous_filename].filter(Boolean))
    .map(classifyFile)
    .reduce((a, b) => (RISKS.indexOf(b) > RISKS.indexOf(a) ? b : a), 'routine');
}

export const PR_KINDS = ['independent-review', 'architecture', 'security-data', 'production'];

const TITLE =
  /^decision kind=(independent-review|scope|architecture|security-data|production) verdict=(approve|revise) number=(\d+) sha=([0-9a-f]{7,40}|-)$/;

// A decision counts only if GitHub says the owner started that exact workflow on the default branch.
export function parseDecision(run, { ownerId, defaultBranch }) {
  const match = TITLE.exec(run.display_title ?? '');
  if (!match) return null;
  if (run.event !== 'workflow_dispatch' || run.conclusion !== 'success') return null;
  if (run.head_branch !== defaultBranch) return null;
  if (run.actor?.id !== ownerId || run.triggering_actor?.id !== ownerId) return null;
  const [, kind, verdict, number, sha] = match;
  return { kind, verdict, number: Number(number), sha, runNumber: run.run_number, url: run.html_url };
}

// The newest decision of a kind wins, and a decision covers one commit only.
export function latestVerdict(decisions, { kind, number, sha }) {
  return (
    decisions
      .filter((d) => d.kind === kind && d.number === number)
      .filter((d) => (kind === 'scope' ? true : d.sha !== '-' && sha.startsWith(d.sha)))
      .sort((a, b) => b.runNumber - a.runNumber)[0] ?? null
  );
}

export function requiredDecisions(risk) {
  return risk === 'high' || risk === 'critical'
    ? ['independent-review', 'security-data']
    : ['independent-review'];
}

export function evaluate({ number, sha, files, decisions }) {
  const risk = classify(files);
  const needed = requiredDecisions(risk);
  const verdicts = Object.fromEntries(
    PR_KINDS.map((kind) => [kind, latestVerdict(decisions, { kind, number, sha })?.verdict ?? null]),
  );
  const missing = needed.filter((kind) => verdicts[kind] !== 'approve');
  const rejected = PR_KINDS.filter((kind) => verdicts[kind] === 'revise');
  return { risk, needed, missing, rejected, allowed: missing.length === 0 && rejected.length === 0 };
}

export function nextFixStep({ attempts, maxFixAttempts }) {
  return attempts >= maxFixAttempts ? 'stop' : 'fix';
}

export function pickNextStory(issues, trustedAuthors) {
  return (
    issues
      .filter((i) => !i.pull_request && i.state === 'open')
      .filter((i) => trustedAuthors.some((t) => t === i.user.id || t === i.user.login))
      .filter((i) => i.labels.some((l) => l.name === 'story'))
      .filter((i) => !i.labels.some((l) => ['needs-human', 'in-progress'].includes(l.name)))
      .sort((a, b) => a.number - b.number)[0] ?? null
  );
}
