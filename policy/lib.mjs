// Pure decision logic: no network access, so every rule here is unit tested.
import { createHash } from 'node:crypto';

export const RISKS = ['routine', 'normal', 'high', 'critical'];

// A file takes the highest risk of every rule it matches.
const RULES = [
  // Critical: the controls themselves, and anything that may hold a secret.
  ['critical', /^\.github\//],
  ['critical', /^policy\//],
  ['critical', /^(.*\/)?(CLAUDE(\.local)?|AGENTS)\.md$/i],
  ['critical', /^(.*\/)?(\.claude\/|\.mcp\.json$)/],
  ['critical', /^docs\/(DELIVERY-PROCESS|REVIEW-SECURITY-STANDARD|AUTOMATIC-REVIEW-HISTORY)\.md$/],
  ['critical', /(^|\/)(\.env|\.gitleaks|\.trivyignore|\.npmrc)/],
  // High: identity, personal data, schema, dependencies and runtime set-up.
  ['high', /(auth|login|session|password|permission|role|privacy|consent|token|credential|secur|account|user|profile|upload)/i],
  ['high', /(^|\/)migrations?\/|\.sql$/i],
  ['high', /(^|\/)(repositor(y|ies)|daos?|quer(y|ies))\/|(^|\/)([\w-]*(Repository|Repositories|Dao|DAO|Query|Queries)|[\w.-]*\b(repository|dao|query|queries))(Impl)?\.\w+$/],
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

// Database code can sit in any file, so the changed lines and the lines around them count too.
// Calling an existing repository is not a new query, so that alone stays normal (see READS_DATA).
const DATABASE_CODE = [
  /jdbc|EntityManager|CriteriaBuilder|DSLContext|MongoTemplate|@(Native)?Query\b|create(Native)?Query(Builder)?\s*\(/i,
  /\b(prisma|knex|sequelize|typeorm|mongoose|sqlalchemy|\w*dbContext)\b|\bDB::|::(query|where\w*)\s*\(/i,
  /\$?(query|execute)Raw|\b(executeQuery|executeUpdate|rawQuery|whereRaw|selectRaw)\b|\b(cursor|cur|conn|connection|db|pool)\.(query|execute)\s*\(/i,
  /\b(insert\s+into|delete\s+from|truncate\s+table)\b|\bupdate\s+\S+\s+set\b/i,
  // In capitals this is SQL. Otherwise it must look like a list of columns, not like a sentence.
  /\bSELECT\b.+\bFROM\b/,
  /\bselect\s+(distinct\s+)?[^\s,]+(\s+as\s+\w+)?(\s*,\s*[^\s,]+(\s+as\s+\w+)?)*\s+from\b/i,
];

function classifyContent({ filename, patch, changes }) {
  if (ROUTINE.test(filename)) return 'routine';
  // GitHub leaves out the text of a very large change. What cannot be read is not proof of low risk.
  if (patch === undefined) return changes > 0 ? 'high' : 'routine';
  return DATABASE_CODE.some((rule) => rule.test(patch)) ? 'high' : 'routine';
}

export function classify(files) {
  // GitHub lists at most 3000 files; an empty or cut-off list is not proof of low risk.
  if (files.length === 0 || files.length >= 3000) return 'critical';
  return files
    .flatMap((f) => [classifyContent(f), ...[f.filename, f.previous_filename].filter(Boolean).map(classifyFile)])
    .reduce((a, b) => (RISKS.indexOf(b) > RISKS.indexOf(a) ? b : a), 'routine');
}

// Claude may never publish a change to a critical file.
export const protectedPaths = (paths) => paths.filter((path) => classifyFile(path) === 'critical');

const MANIFEST = /(^|\/)(pom\.xml|package\.json|requirements[^/]*\.txt)$/;
export const isManifest = (path) => MANIFEST.test(path);

const PLAIN_VERSION = /^[\^~]?\d+(\.\d+){0,2}(-[\w.]+)?$/;

// Everything a manifest pulls in, as comparable names. Plain version numbers are left out,
// so an update is not a change. Any other source (git, URL, alias, tag) is part of the name.
export function dependencies(path, text) {
  if (path.endsWith('.json')) {
    const json = JSON.parse(text || '{}');
    const { name, version, description, private: _p, type, scripts, ...rest } = json;
    const out = [];
    const walk = (value, trail) => {
      if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => walk(v, `${trail}/${k}`));
      else out.push(PLAIN_VERSION.test(value) ? trail : `${trail}=${value}`);
    };
    walk(rest, '');
    return out;
  }
  if (path.endsWith('.xml')) {
    const xml = text.replace(/<!--[\s\S]*?-->/g, '');
    const values = (tag) => [...xml.matchAll(new RegExp(`<${tag}>\\s*([^<]*?)\\s*</${tag}>`, 'g'))].map((m) => `${tag}=${m[1]}`);
    const pairs = [...xml.matchAll(/<groupId>\s*([^<]*?)\s*<\/groupId>\s*<artifactId>\s*([^<]*?)\s*<\/artifactId>/g)];
    return [...pairs.map((m) => `${m[1]}:${m[2]}`), ...['groupId', 'artifactId', 'module', 'url', 'systemPath'].flatMap(values)];
  }
  return text
    .split('\n')
    .map((l) => l.replace(/(^|\s)#.*$/, '').trim())
    .filter(Boolean)
    .map((l) => l.replace(/\s*(==|>=|<=|~=|<|>)\s*[\w.*]+(\s*,\s*(==|>=|<=|~=|!=|<|>)\s*[\w.*]+)*$/, ''));
}

// New services, containers, frameworks and libraries are design decisions. Version updates are not.
// Manifests need their full text before and after. Without it, or if it cannot be read, assume a new library.
export function changesArchitecture(files) {
  return files.some(({ filename, before, after }) => {
    if (/(^|\/)(Dockerfile[^/]*|compose[^/]*\.ya?ml)$/.test(filename)) return true;
    if (!isManifest(filename)) return false;
    if (before === undefined || after === undefined) return true;
    try {
      const known = new Set(dependencies(filename, before));
      // A property could hide a changed name, so a name built from one always needs a decision.
      return dependencies(filename, after).some((name) => !known.has(name) || /^[^=]*\$\{|^(groupId|artifactId)=.*\$\{/.test(name));
    } catch {
      return true;
    }
  });
}

export function isReviewLink(link) {
  try {
    const url = new URL(link);
    return url.protocol === 'https:' && url.hostname.includes('.') && url.pathname.length > 1 && !/\s/.test(link);
  } catch {
    return false;
  }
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
  // For scope, the last value is the code of the milestone's text. Without that code an approval covers nothing.
  if (kinds.includes('scope') ? kinds.length > 1 : sha === '-') return [];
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

// Files the automatic reviewer may never clear, even at a low risk level: it cannot read them
// properly, or they decide how code is built, checked or run.
const NOT_AUTOMATIC = [
  /(^|\/)(dist|build|vendor|generated|node_modules|infra|deploy|deployment|terraform|k8s|helm|backups?|seeds?|seeders?)\//i,
  /\.(min\.\w+|lock|lockfile|map|snap|tf|tfvars|sh|bash|ps1|bat|cmd|ya?ml|toml|ini|cfg|conf|properties|gradle|kts)$/i,
  /(^|\/)(composer\.json|go\.(mod|sum)|Gemfile|Makefile|Procfile|tsconfig[^/]*\.json|[^/]*\.config\.\w+|\.[^/]+)$/i,
  /(crypt|cipher|hash|seed|schema)/i,
  // Shared code: a small change here can reach many places.
  /(^|\/)(shared|common|core|libs?|utils?|helpers?|hooks|services?)\/|(utils?|helpers?|shared|common)\.\w+$/i,
  /(^|\/)use[A-Z]\w*\.tsx?$/,
];
// Another language needs its own trial first, and a way to follow what a file uses. A Java file can use
// any class in its package without naming the file, so Java is left out.
const TRIED = /(?<!\.d)\.tsx?$/;
const isTest = (path) => /(^|\/)(tests?|e2e|__tests__)\/|[._-](test|spec)\.\w+$|Tests?\.java$/.test(path);

// Code that calls the database layer can return a record to the wrong person. Two reviews by the same
// AI family can both miss that, so someone else must look. Tests are left out: page tests use "findBy..." too.
// An empty findFirst() is an ordinary Java call on a list, so it is left out as well.
const READS_DATA =
  /\w*(Repository|Repositories|Dao|DAO)\b|\brepositor(y|ies)\b|\.(findAll\w*|findBy\w+|findOne\w*|findMany|findFirst\w+|findUnique\w*|getReferenceById|existsBy\w+|countBy\w+|save|saveAll|deleteBy\w+|deleteAll\w*)\s*\(|\.findFirst\s*\(\s*[^\s)]/;

// Larger changes hide more. The limit covers the whole pull request, tests included.
export const MAX_AUTOMATIC_LINES = 100;
export const isSmall = (files) =>
  files.every((f) => Number.isInteger(f.changes) && f.changes >= 0) && files.reduce((sum, f) => sum + f.changes, 0) <= MAX_AUTOMATIC_LINES;

// The whole file is needed, because one changed line in a date calculation may not show what the code is about.
export const needsText = (file) => TRIED.test(file.filename) && file.status !== 'removed';

const wordSet = (text) => new Set(text.trim().split(/\s+/));
// A second net, for risky subjects inside a listed folder. Words can be missed, so the folder list is the main limit.
// Subjects where a small mistake is easy to miss. In the trials, both reviews missed a real one in a date calculation.
const RISKY_WORDS = wordSet(`
  time times timer timeout timezone date dates datetime day days week weeks weekday month months year years hour hours minute minutes millis
  interval intervals delay delays debounce throttle poll polling idle animation performance intl
  today tomorrow yesterday calendar clock instant duration zone zoned chrono cron schedule scheduled scheduler scheduling reminder reminders due birth birthday deadline expiry expires expired
  money price prices pricing amount amounts currency currencies tax taxes vat invoice invoices pay payment payments paid payroll salary salaries wage wages
  fee fees discount discounts refund refunds balance balances cost costs bill billing charge charges credit credits debit loan interest decimal cents subtotal ledger budget
  thread threads runnable callable executor executors synchronized volatile atomic concurrent concurrency lock locks locked unlock mutex semaphore latch parallel completable
  auth authenticate authenticated authentication authorize authorized authorization permission permissions roles login session password token secret credential credentials cookie
  member members principal tenant tenants company companies user users customer customers employee employees account accounts email phone privacy personal
  storage dangerously inner outer eval location navigator beacon clipboard xml analytics tracking
`);
// Every page that loads data has these words somewhere, so only the changed lines and the lines around them count.
const WAITING_WORDS = wordSet('async await promise fetch axios abort effect worker subscribe observable websocket query mutation suspense transition deferred microtask');

// "setDueDate" and "DUE_DATE" both hold the word "date". "update" does not.
const words = (text) =>
  text.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2').toLowerCase().split(/[^a-z]+/);
const mentions = (text, list) => words(text).some((word) => list.has(word));
// Screen code gets its power from a few places. Closing those is safer than naming every browser function.
const BEYOND_THE_SCREEN = [
  /\b(window|document|globalThis|self|process)\b/,
  // Objects that can run code, send data or keep it: WebSocket, Function, Worker and all others not named here.
  /\bnew\b(?!\s+(Error|Map|Set|Array)\b)/,
  // These names are refused wherever they stand, not only in a call: a comment, quotes or another name for the
  // same thing would hide the call. So a harmless "open" is refused too.
  /\b(Function|constructor|eval|require|postMessage|open|send|sendBeacon)\b|\bimport\s*\(/,
  // Raw HTML, links and other places where text can become code or an address.
  /\w+HTML|\b(srcDoc|srcdoc|href|src|formAction|setAttribute|createContextualFragment)\b|\baction\b['"`\]\s]*[=:,}/]/,
  // Other windows, and ways to write a name so that it cannot be read here.
  /\b(parent|top|frames|opener)\s*(\?\.|[.[/])/,
  /\\[ux]|[\w)\]]\[['"`]/,
  // Only React and files in the same folder or below. Anything else may bring any of the above.
  /\b(from|import)\s*['"](?!(react|\.\/(?!.*\.\.)[^'"]*)['"])/,
  // A comment inside an import could hide it from the check of local files, and "import.meta" can load files by pattern.
  /\b(from|import)\s*\/[*/]|\bimport\s*\.\s*meta\b/,
];

// What page tests normally use, and what would match by accident.
const TEST_TOOLS =
  /\b(from|import)\s*['"](vitest|@testing-library\/(react|user-event|jest-dom(\/vitest)?))['"]|\buserEvent\b|toHaveBeenCalledTimes|\bnew (Response|Promise)\b|\bdocument\.(activeElement|body)\b(?!\s*[?!]?\s*[.[=/])/g;

// Only folders the owner has listed as low risk. Without a list, nothing qualifies.
const inFolder = (path, folders) => (folders ?? []).some((folder) => /^[^/.].*\/$/.test(folder) && path.startsWith(folder)) && !path.includes('..');

// What an import without an extension could mean. If more than one of these files exists, it is not clear which one is used.
const ENDINGS = ['', '.ts', '.tsx', '.d.ts', '.js', '.jsx', '.mjs', '.mts', '.cjs', '.cts', '.json', '.css'];

// The only packages that code or tests may use. Any other name could be a package or an alias for a local file.
const PACKAGES = /^(react|vitest|@testing-library\/(react|user-event|jest-dom(\/vitest)?))$/;

// The local files that a file imports or passes on, as paths. null = cannot be told for certain, and the caller must refuse it.
// paths = the ordinary files in the repository. Folders ("./list" for "./list/index.ts") are not followed, so they give null.
export function localImports(path, text, paths) {
  const specs = [...text.matchAll(/\b(?:from|import)\s*(['"])(.*?)\1/g)].map((m) => m[2]).filter((spec) => !PACKAGES.test(spec));
  return specs.map((spec) => {
    if (!/^\.\/[\w-]+([./][\w-]+)*$/.test(spec)) return null;
    const base = path.replace(/[^/]*$/, '') + spec.slice(2);
    const found = ENDINGS.map((ending) => base + ending).filter((name) => paths.has(name));
    return found.length === 1 && TRIED.test(found[0]) ? found[0] : null;
  });
}

// A harmless screen could hand the risky work to a file that is not part of the change. So every local file it uses,
// directly or through other files, must pass the same rules in full.
// source = { paths, texts }: the ordinary files in the repository, and the exact text of the ones that are used.
const MAX_USED_FILES = 50;
function usesOnlyCheckedFiles(files, folders, source = { paths: new Set(), texts: new Map() }) {
  const own = new Map(files.map((f) => [f.filename, f.text]));
  const textOf = (path) => own.get(path) ?? source.texts.get(path);
  const todo = files.map((f) => ({ path: f.filename, screen: !isTest(f.filename) }));
  const seen = new Set();
  while (todo.length) {
    const { path, screen } = todo.pop();
    for (const used of localImports(path, textOf(path), source.paths)) {
      // Not known which file, or its text could not be read.
      if (used === null || !textOf(used)) return false;
      const text = textOf(used);
      const key = `${screen} ${used}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (seen.size > MAX_USED_FILES) return false;
      // A test may use a page that loads data. A screen may not start to use one without an independent look.
      if (screen && (isTest(used) || mentions(text, WAITING_WORDS))) return false;
      if (!own.has(used) && !isHarmless(used, text, folders)) return false;
      todo.push({ path: used, screen });
    }
  }
  return true;
}

function isHarmless(path, text, folders) {
  if (!['routine', 'normal'].includes(classify([{ filename: path, patch: text, changes: 1 }]))) return false;
  if (!TRIED.test(path) || NOT_AUTOMATIC.some((rule) => rule.test(path)) || !inFolder(path, folders)) return false;
  const code = isTest(path) ? text.replace(TEST_TOOLS, '') : text;
  if (mentions(path, RISKY_WORDS) || mentions(code, RISKY_WORDS) || BEYOND_THE_SCREEN.some((rule) => rule.test(code))) return false;
  return isTest(path) || !READS_DATA.test(code);
}

export function canReviewAutomatically(files, folders, source) {
  if (!['routine', 'normal'].includes(classify(files)) || changesArchitecture(files) || !isSmall(files)) return false;
  const harmless = files.every((file) => {
    const paths = [file.filename, file.previous_filename].filter(Boolean);
    // What a removed file did elsewhere cannot be seen in the change.
    if (file.status === 'removed') return false;
    // No patch text means the file is binary, too large, or only renamed.
    if (!file.patch || paths.some((p) => !TRIED.test(p) || NOT_AUTOMATIC.some((rule) => rule.test(p)))) return false;
    if (paths.some((p) => !inFolder(p, folders) || mentions(p, RISKY_WORDS))) return false;
    if (!file.text || !isHarmless(file.filename, `${file.patch}\n${file.text}`, folders)) return false;
    // Page tests wait for the page, so this is only for the code itself.
    return isTest(file.filename) || !mentions(file.patch, WAITING_WORDS);
  });
  return harmless && usesOnlyCheckedFiles(files, folders, source);
}

const REVIEW_TITLE = /^claude review number=(\d+) sha=([0-9a-f]{40}) story=([0-9a-f]{64})$/;

// Identifies the exact story text. Any edit to the title or body gives another value.
export const storyFingerprint = ({ number, title, body }) =>
  createHash('sha256').update(JSON.stringify([number, title, body ?? ''])).digest('hex');

// The review workflow succeeds only for a valid "approve". Every other ending is not an approval.
export function parseAutomaticReview(run, { defaultBranch, reviewWorkflow }) {
  const match = REVIEW_TITLE.exec(run.display_title ?? '');
  if (!match || run.event !== 'workflow_dispatch' || run.head_branch !== defaultBranch) return null;
  if (run.path?.split('@')[0] !== `.github/workflows/${reviewWorkflow}`) return null;
  // Running the same run again replaces its old answer, which may have been "revise". So only a first attempt can approve.
  const approved = run.conclusion === 'success' && run.run_attempt === 1;
  const verdict = run.status !== 'completed' ? 'pending' : approved ? 'approve' : 'revise';
  return { number: Number(match[1]), sha: match[2], story: match[3], verdict, runNumber: run.run_number, rules: run.head_sha };
}

// One review can miss what the next one finds, so two separate runs must approve the same commit and story, both with the
// rules that are on the default branch now. Any other ending of any run is a "revise" that later runs cannot take away.
// Returns approve, revise, pending, or null when another review is needed.
export const NEEDED_APPROVALS = 2;
// The default branch may move on between reviews. This stops an endless series of them.
export const MAX_REVIEWS = 6;
export function automaticResult(reviews, { number, sha, story, rules }) {
  if (!story || !rules) return null;
  const about = reviews.filter((r) => r.number === number && r.sha === sha && r.story === story);
  if (about.some((r) => !['approve', 'pending'].includes(r.verdict))) return 'revise';
  if (about.some((r) => r.verdict === 'pending')) return 'pending';
  const runs = new Set(about.filter((r) => r.rules === rules).map((r) => r.runNumber));
  if (runs.size >= NEEDED_APPROVALS) return 'approve';
  return about.length >= MAX_REVIEWS ? 'revise' : null;
}

// Numbers the lines under "Acceptance criteria" in a story: C1, C2 and so on. Indented lines belong to the line above.
export function acceptanceCriteria(body) {
  const section = (body ?? '').replace(/\r/g, '').split(/^#{1,6} +/m).find((part) => /^acceptance criteria\s*\n/i.test(part));
  if (!section) return [];
  const items = [];
  for (const line of section.split('\n').slice(1)) {
    if (!line.trim()) continue;
    const text = line.replace(/^\s*([-*+]|\d+[.)])\s+(\[[ x]\]\s+)?/i, '').trim();
    if (/^\s{2,}/.test(line) && items.length) items[items.length - 1] += ` ${text}`;
    else items.push(text);
  }
  return items.map((text, i) => ({ id: `C${i + 1}`, text }));
}

// File names cannot show that a change decides who may see something, so the reviewer must say it.
// Only a clear "no" with a reason counts. This catches honest doubt; it does not prove that a change is safe.
export const NEEDS_INDEPENDENT = 'The change may affect access, the separation of companies or people, or private data. It needs an independent review.';

function clearlyNotSensitive(sensitive) {
  return sensitive.answer === 'no' && sensitive.reason.length >= 20;
}

// Reads the answer line by line: one point, one line, in a fixed order, and END as the last one. There are no brackets or quotes that could go wrong.
// Everything that could be read in two ways gives null. Nothing is repaired or guessed.
const REVIEW_LINES = [
  /^COMMIT (?<commit>\S+)$/,
  /^VERDICT (?<verdict>approve|revise)$/,
  /^CRITERION (?<id>C\d+) (?<met>met|not met): (?<text>.+)$/,
  /^BLOCKING (?<file>\S+): (?<text>.+)$/,
  /^NOTE (?<text>.+)$/,
  /^SENSITIVE (?<answer>yes|no|uncertain): (?<text>.+)$/,
  /^END$/,
];
// Invisible characters, or one of the words above inside a point: two points may have run together, so a problem could hide in a note.
const UNCLEAR = /[^\P{C}\t]|[\u2028\u2029]|\b(COMMIT|VERDICT|CRITERION|BLOCKING|SENSITIVE)\b/u;

export function parseReview(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const kinds = lines.map((line) => REVIEW_LINES.findIndex((form) => form.test(line)));
  const inOrder = kinds.every((kind, i) => kind >= 0 && (i === 0 || kind >= kinds[i - 1]));
  const once = [0, 1, 5, 6].every((kind) => kinds.filter((k) => k === kind).length === 1);
  if (!inOrder || !once || new Set(lines).size !== lines.length) return null;
  const found = lines.map((line, i) => REVIEW_LINES[kinds[i]].exec(line).groups ?? {});
  const texts = found.flatMap((point) => [point.text, point.file].filter((value) => value !== undefined));
  if (texts.some((value) => UNCLEAR.test(value) || !/[\p{L}\p{N}]/u.test(value))) return null;
  const all = (kind) => found.filter((_, i) => kinds[i] === kind);
  return {
    commit: all(0)[0].commit,
    verdict: all(1)[0].verdict,
    criteria: all(2).map((c) => ({ id: c.id, met: c.met === 'met', evidence: c.text })),
    blocking: all(3).map((b) => ({ file: b.file, problem: b.text })),
    notes: all(4).map((n) => n.text),
    sensitive: { answer: all(5)[0].answer, reason: all(5)[0].text },
  };
}

// Strict check of what the reviewer wrote. expected = the ids of every criterion in the story. Returns a list of problems; an empty list means a valid approval.
export function checkReview(text, sha, expected) {
  const review = parseReview(text);
  if (!review) return ['The review is not in the required format.'];
  const { blocking, commit, criteria, sensitive, verdict } = review;
  const problems = [];
  if (commit !== sha) problems.push('The review is for another commit.');
  if (expected.length === 0) problems.push('The story has no acceptance criteria.');
  const ids = criteria.map((c) => c.id);
  const skipped = expected.filter((id) => !ids.includes(id));
  if (skipped.length) problems.push(`Not checked: ${skipped.join(', ')}.`);
  if (new Set(ids).size !== ids.length) problems.push('A criterion is answered twice.');
  if (ids.some((id) => !expected.includes(id))) problems.push('The review answers a criterion that is not in the story.');
  if (!criteria.every((c) => c.met)) problems.push('An acceptance criterion is not met.');
  if (blocking.length) problems.push('The review lists blocking problems.');
  if (verdict !== 'approve') problems.push('The verdict is not "approve".');
  if (!clearlyNotSensitive(sensitive)) problems.push(NEEDS_INDEPENDENT);
  return problems;
}

// automatic = { mode, folders, reviews, story, rules }. A review counts only for the story text as it is now. Only mode "active" lets an automatic review count.
// source = the files in the repository that the change uses, see usesOnlyCheckedFiles.
/** A code for the exact text of a milestone, so that a scope approval holds only for what the owner approved. */
export function scopeFingerprint({ number, title, description }) {
  return createHash('sha256').update(JSON.stringify([number, title, description ?? ''])).digest('hex').slice(0, 40);
}

export function isScopeApproved(decisions, milestone) {
  if (milestone?.state !== 'open') return false;
  const newest = latestVerdict(decisions, { kind: 'scope', number: milestone.number });
  return newest?.verdict === 'approve' && newest.sha === scopeFingerprint(milestone);
}

/** Without the owner's click on the review, only an open story in a milestone with an approved scope may merge. */
function isApprovedStory(issue, decisions) {
  return issue?.state === 'open' && issue.labels.some((l) => l.name === 'story') && isScopeApproved(decisions, issue.milestone);
}

export function evaluate({ number, sha, files, source, decisions, automatic = { mode: 'off', reviews: [] } }) {
  const needed = requiredDecisions(files);
  const verdicts = Object.fromEntries(
    PR_KINDS.map((kind) => [kind, latestVerdict(decisions, { kind, number, sha })?.verdict ?? null]),
  );
  const eligible = canReviewAutomatically(files, automatic.folders, source);
  const automaticVerdict = automaticResult(automatic.reviews, { number, sha, story: automatic.story, rules: automatic.rules });
  const scoped = isApprovedStory(automatic.issue, decisions);
  // The owner's recorded result always comes first. The automatic one only fills a gap.
  if (automatic.mode === 'active' && eligible && scoped && verdicts['independent-review'] === null && automaticVerdict === 'approve') {
    verdicts['independent-review'] = 'approve';
  }
  const missing = needed.filter((kind) => verdicts[kind] !== 'approve');
  const rejected = PR_KINDS.filter((kind) => verdicts[kind] === 'revise');
  const pending = PR_KINDS.some((kind) => verdicts[kind] === 'pending');
  const allowed = missing.length === 0 && rejected.length === 0 && !pending;
  return { risk: classify(files), needed, missing, rejected, allowed, eligible, automaticVerdict };
}

export function nextFixStep({ attempts, maxFixAttempts }) {
  return attempts >= maxFixAttempts ? 'stop' : 'fix';
}

// The owner types the verdict and the number by hand, so a stray click on a filled-in form decides nothing.
export function isConfirmed(text, verdict, number) {
  return String(text ?? '').trim().replace(/\s+/g, ' ').toUpperCase() === `${verdict} ${number}`.toUpperCase();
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
