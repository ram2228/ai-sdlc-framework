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

// Claude may never publish a change to a critical file.
export const protectedPaths = (paths) => paths.filter((path) => classifyFile(path) === 'critical');

const depNames = (patch, sign) => {
  const lines = patch.split('\n').filter((l) => l.startsWith(sign));
  return new Set(lines.flatMap((l) => l.match(/<artifactId>[^<]+|"(@?[a-z][\w./-]*)"\s*:\s*"[~^<>=]?\d/i)?.slice(0, 1) ?? []).map((m) => m.replace(/"\s*:.*$/, '')));
};

// New services, containers, frameworks and libraries are design decisions. Version updates are not.
export function changesArchitecture(files) {
  return files.some(({ filename, patch }) => {
    if (/(^|\/)(Dockerfile[^/]*|compose[^/]*\.ya?ml)$/.test(filename)) return true;
    if (!/(^|\/)(pom\.xml|package\.json|requirements[^/]*\.txt)$/.test(filename)) return false;
    if (!patch || filename.endsWith('.txt')) return true;
    const before = depNames(patch, '-');
    return [...depNames(patch, '+')].some((name) => !before.has(name));
  });
}

export const PR_KINDS = ['independent-review', 'architecture', 'security-data', 'production'];

const TITLE =
  /^decision verdict=(approve|revise) review=(true|false) architecture=(true|false) security=(true|false) production=(true|false) scope=(true|false) number=(\d+) sha=([0-9a-f]{40}|-)$/;

// Only the owner, starting the workflow on the default branch, can decide.
// One run can hold several decisions. Returns [] for anything else.
export function parseDecisions(run, { ownerId, defaultBranch }) {
  const match = TITLE.exec(run.display_title ?? '');
  if (!match || run.event !== 'workflow_dispatch' || run.head_branch !== defaultBranch) return [];
  if (run.actor?.id !== ownerId || run.triggering_actor?.id !== ownerId) return [];
  const finished = run.status === 'completed';
  if (finished && run.conclusion !== 'success') return [];
  const [, verdict, ...rest] = match;
  const [number, sha] = rest.slice(5);
  const kinds = [...PR_KINDS, 'scope'].filter((_, i) => rest[i] === 'true');
  // Scope belongs to a milestone and the rest to one commit, so they never share a run.
  if (kinds.includes('scope') ? kinds.length > 1 || sha !== '-' : sha === '-') return [];
  return kinds.map((kind) => ({
    kind,
    verdict: finished ? verdict : 'pending',
    number: Number(number),
    sha,
    runNumber: run.run_number,
    url: run.html_url,
  }));
}

// The newest decision wins. One that is still being recorded counts as "pending" and blocks.
export function latestVerdict(decisions, { kind, number, sha }) {
  return (
    decisions
      .filter((d) => d.kind === kind && d.number === number && (kind === 'scope' || d.sha === sha))
      .sort((a, b) => b.runNumber - a.runNumber)[0] ?? null
  );
}

export function requiredDecisions(files) {
  const needed = ['independent-review'];
  if (changesArchitecture(files)) needed.push('architecture');
  if (['high', 'critical'].includes(classify(files))) needed.push('security-data');
  return needed;
}

export function evaluate({ number, sha, files, decisions }) {
  const needed = requiredDecisions(files);
  const verdicts = Object.fromEntries(
    PR_KINDS.map((kind) => [kind, latestVerdict(decisions, { kind, number, sha })?.verdict ?? null]),
  );
  const missing = needed.filter((kind) => verdicts[kind] !== 'approve');
  const rejected = PR_KINDS.filter((kind) => verdicts[kind] === 'revise');
  const pending = PR_KINDS.some((kind) => verdicts[kind] === 'pending');
  const allowed = missing.length === 0 && rejected.length === 0 && !pending;
  return { risk: classify(files), needed, missing, rejected, allowed };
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
