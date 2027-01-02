'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');

const REPO = 'kringlan-eyjolfur/prufa';
const ISSUE = 29;
const VERSION = 'v0.30';
const BRANCH = 'codex/prufa-' + VERSION;
const CI = 'Prufa CI';
const PAGES = 'pages build and deployment';
const BASE = 'repos/' + REPO;
const MARKER = '<!-- prufa-status-watch:' + VERSION + ' issue:' + ISSUE + ' -->';
const ISSUE_REF = new RegExp('^Refs #' + ISSUE + '(?:\\s|$)', 'm');
const OWNER = 'kringlan-eyjolfur';
const BOT = 'github-actions[bot]';
const REQUIRED_STEPS = [
  'Test release gate helpers',
  'Test OpenHands runner guards',
  'Test status watcher',
  'Verify static site in Edge'
];
const url = 'https://github.com/' + REPO;
const isSha = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
const validId = value => Number.isSafeInteger(value) && value > 0;
const clean = value => String(value ?? '').replace(/[\r\n\x00-\x1f`|@<>]/g, ' ').slice(0, 140);
const iso = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value) ? value : '';
const query = params => '?' + new URLSearchParams(params).toString();

function eligiblePR(pr) {
  if (!pr || !validId(pr.number) || !isSha(pr.head?.sha)) return false;
  return pr.base?.ref === 'main' && pr.base?.repo?.full_name === REPO &&
    pr.head?.ref === BRANCH && pr.head?.repo?.full_name === REPO &&
    ISSUE_REF.test(pr.body || '') &&
    (pr.state === 'open' || (pr.merged === true && isSha(pr.merge_commit_sha)));
}

function relevantRun(run, pr, name, event, branch, sha) {
  if (!validId(run.id) || !isSha(run.head_sha) || !validId(run.run_attempt) ||
      run.name !== name || run.event !== event || run.head_branch !== branch ||
      run.head_repository?.full_name !== REPO || run.repository?.full_name !== REPO) return false;
  if (sha && run.head_sha !== sha) return false;
  if (event === 'pull_request') {
    // GitHub may return no pull_requests for PR runs. The dedicated same-repo
    // branch, verified unique PR, creation time, and exact current SHA bind it.
    if (!iso(run.created_at) || !iso(pr.created_at) || run.created_at < pr.created_at) return false;
    if (run.pull_requests?.length && !run.pull_requests.some(p => p.number === pr.number)) return false;
  }
  return true;
}

function uniqueRuns(runs) {
  const byId = new Map();
  for (const run of runs) {
    const prev = byId.get(run.id);
    if (!prev || run.run_attempt > prev.run_attempt ||
        (run.run_attempt === prev.run_attempt && String(run.updated_at) >= String(prev.updated_at))) {
      byId.set(run.id, run);
    }
  }
  return [...byId.values()];
}

function latest(runs) {
  return [...runs].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)) || b.id - a.id)[0];
}

function exactJob(job, run) {
  return job.head_sha === run.head_sha && job.status === 'completed' &&
    job.conclusion === 'success' && validId(job.id) &&
    job.check_run_url === 'https://api.github.com/' + BASE + '/check-runs/' + job.id;
}

function outcome(run, jobs = [], kind = 'ci') {
  if (!run) return { state: 'WAITING_CI', reason: 'Engin staðfest keyrsla á þessu SHA' };
  const info = { run, state: 'WAITING_CI', reason: 'Keyrsla í bið eða gangi' };
  if (run.status !== 'completed') return info;
  const failed = jobs.find(job => job.status === 'completed' && job.conclusion !== 'success');
  if (run.conclusion !== 'success') {
    const step = failed?.steps?.find(x => x.conclusion === 'failure' || x.conclusion === 'timed_out');
    return { ...info, state: 'FAIL', job: failed, reason: 'Run: ' + clean(run.conclusion) +
      (failed ? '; job: ' + clean(failed.name) : '') +
      (step ? '; step: ' + clean(step.name) : '') + '. Agent les job-logg og greinir rót áður en lagað er.' };
  }
  const required = kind === 'pages' ? ['build', 'report-build-status', 'deploy'] : ['browser'];
  for (const name of required) {
    const job = jobs.find(j => j.name === name);
    if (!job || !exactJob(job, run)) return { ...info, state: 'UNVERIFIED', job, reason: 'Success run án staðfests check á réttu SHA: ' + name };
    if (kind === 'ci' && REQUIRED_STEPS.some(step => !job.steps?.some(s => s.name === step && s.status === 'completed' && s.conclusion === 'success'))) {
      return { ...info, state: 'UNVERIFIED', job, reason: 'Skyldupróf ekki öll staðfest í browser-job' };
    }
  }
  return { ...info, state: 'PASS', job: jobs.find(j => j.name === (kind === 'pages' ? 'deploy' : 'browser')), reason: 'Skyldu-checks staðfest á réttu SHA' };
}

function readRepairCount(comments, pr) {
  const rows = comments.filter(c => c.user?.login === OWNER && typeof c.body === 'string')
    .sort((a, b) => b.id - a.id);
  for (const comment of rows) {
    const marker = comment.body.match(/<!-- prufa-repairs:v1 pr=(\d+) head=([0-9a-f]{40}) count=(\d+) -->/);
    if (marker && Number(marker[1]) === pr.number && marker[2] === pr.head.sha && Number.isSafeInteger(Number(marker[3]))) {
      return { count: Number(marker[3]), at: iso(comment.updated_at) || iso(comment.created_at) };
    }
  }
  return { count: null, at: '' };
}

function decision(pr, p, main, pages, attempts, repairs) {
  if (attempts > 4) return ['BLOCKED', 'CI-þak 4 farið yfir; eigandi þarf að heimila frekara framhald.'];
  if (p.state === 'UNVERIFIED') return ['BLOCKED', p.reason];
  if (p.state === 'FAIL') {
    if (attempts >= 4 || (repairs !== null && repairs >= 2)) return ['BLOCKED', 'CI/lagfæringarþak náð; ekki endurkeyra. ' + p.reason];
    return ['CI FAIL', p.reason + (repairs === null ? ' Fjöldi sambærilegra lagfæringa óstaðfestur; agent skráir áður en framhald er heimilað.' : '')];
  }
  if (p.state !== 'PASS') return ['WAITING_CI', 'Bíða eftir skylduprófum á núverandi PR SHA.'];
  if (!pr.merged) return ['CI PASS', 'Workflow-breyting: eigandi yfirfer og sameinar handvirkt; engin sjálfvirk merge-heimild.'];
  if (main.state === 'FAIL' || main.state === 'UNVERIFIED' || pages.state === 'FAIL' || pages.state === 'UNVERIFIED') {
    return ['BLOCKED', 'Main CI eða Pages óstaðfest/féll; greina viðeigandi run. Engin sjálfvirk rollback.'];
  }
  if (main.state === 'PASS' && pages.state === 'PASS') return ['MERGE/RELEASE', 'Main CI og Pages staðfest; agent þarf lifandi ' + VERSION + '/commit/virkni og rollback-viðmið áður en DONE er skráð.'];
  return ['MERGE/RELEASE', 'Sameinað; bíða eftir main CI og Pages á release SHA.'];
}

function stageLine(label, item) {
  if (!item?.run) return '| ' + label + ' | ' + (item?.state || '—') + ' | — | — |';
  const run = item.run;
  const job = item.job && validId(item.job.id) ? ', [job ' + item.job.id + '](' + url + '/actions/runs/' + run.id + '/job/' + item.job.id + ')' : '';
  const state = item.state === 'PASS' ? 'PASS' : item.state;
  return '| ' + label + ' | ' + state + ' | `' + run.head_sha + '` | [run ' + run.id +
    '](' + url + '/actions/runs/' + run.id + ') (attempt ' + run.run_attempt + ')' + job + ' |';
}

function makeCheckpoint(pr, p, main, pages, attempts, repair, currentMain) {
  const [state, next] = decision(pr, p, main, pages, attempts, repair.count);
  const stamps = [iso(pr.created_at), iso(pr.merged_at), repair.at, ...[p, main, pages].map(x => iso(x?.run?.updated_at))].filter(Boolean).sort();
  return [
    MARKER,
    '## Framhaldspunktur — sjálfvirkt GitHub Actions stöðueftirlit',
    '**Staða: ' + state + '** · Síðasta staðfesta breyting: ' + (stamps.at(-1) || 'óstaðfest'),
    '',
    '- Agent: ChatGPT/Codex Cloud · GPT-6.2 (undirútgáfa óstaðfest) · handvirkt val eiganda fyrir Issue #' + ISSUE + '.',
    '- Branch: `' + BRANCH + '` · [PR #' + pr.number + '](' + url + '/pull/' + pr.number + ')',
    '- Head: `' + pr.head.sha + '` · release SHA: ' + (pr.merged ? '`' + pr.merge_commit_sha + '`' : 'óútgefið'),
    '- Núverandi main: ' + (currentMain ? '`' + currentMain + '`' : 'ekki lesið fyrr en merge'),
    '- PR CI-keyrslur/attempts: **' + attempts + '/4** · sambærilegar lagfæringar: **' + (repair.count === null ? 'óstaðfest' : repair.count + '/2') + '**',
    '',
    '| Stig | Niðurstaða | SHA | Sönnun |',
    '|---|---|---|---|',
    stageLine('PR CI', p),
    stageLine('Main CI', main),
    stageLine('Pages deploy', pages),
    '',
    '**Næsta aðgerð / hindrun:** ' + next,
    '',
    'Vaktari notar eingöngu GitHub API og uppfærir þessa einu athugasemd ef staðfest gögn breytast. Engin AI-köll, rerun, merge, deployment eða Issue-lokun. DONE og rótargreining eru á ábyrgð valins agents/Copilot.'
  ].join('\n');
}

// gh API wrapper: fixed repository paths, no shell interpolation, no token/log
// content in output. POST/PATCH is used only for the one pilot Issue comment.
function api(method, path, body) {
  if (!path.startsWith(BASE + '/')) throw new Error('API path outside pilot repository');
  const args = ['api', '--method', method, path];
  if (body !== undefined) args.push('--input', '-');
  const result = spawnSync('gh', args, { encoding: 'utf8', input: body === undefined ? undefined : JSON.stringify(body), maxBuffer: 8 * 1024 * 1024, timeout: 30000 });
  if (result.error || result.status !== 0) throw new Error('GitHub API failed: ' + method + ' ' + path.split('?')[0]);
  return JSON.parse(result.stdout);
}

async function list(request, path, key, params = {}) {
  const result = [];
  for (let page = 1; page <= 10; page++) {
    const data = await request('GET', path + query({ ...params, per_page: 100, page }));
    const items = key ? data[key] : data;
    if (!Array.isArray(items)) throw new Error('Invalid paginated API response');
    result.push(...items);
    if (items.length < 100) return result;
  }
  throw new Error('Pagination limit reached; refuse partial history');
}

async function reconcile(request, trigger = null) {
  const issuePath = BASE + '/issues/' + ISSUE;
  const issue = await request('GET', issuePath);
  if (issue.state !== 'open' || issue.pull_request) return 'skip: pilot issue not open';
  const matches = await list(request, BASE + '/pulls', null, { state: 'all', head: OWNER + ':' + BRANCH, base: 'main' });
  const candidates = matches.filter(p => p.head?.ref === BRANCH && p.head?.repo?.full_name === REPO && p.base?.ref === 'main');
  if (candidates.length !== 1 || !validId(candidates[0].number)) return 'skip: no unique pilot PR';
  const prPath = BASE + '/pulls/' + candidates[0].number;
  const pr = await request('GET', prPath);
  if (!eligiblePR(pr)) return 'skip: PR outside pilot scope';
  if (trigger) {
    // Only the current PR head or its exact released SHA may trigger a write.
    // Unrelated/stale workflow_run events cannot advance this checkpoint.
    if (trigger.head_repository?.full_name !== REPO ||
        !((trigger.name === CI && trigger.event === 'pull_request' && trigger.head_branch === BRANCH && trigger.head_sha === pr.head.sha) ||
          (pr.merged && [CI, PAGES].includes(trigger.name) && trigger.head_branch === 'main' && trigger.head_sha === pr.merge_commit_sha))) {
      return 'skip: unrelated or stale workflow event';
    }
  }
  const prRuns = uniqueRuns((await list(request, BASE + '/actions/workflows/prufa-ci.yml/runs', 'workflow_runs', { event: 'pull_request', branch: BRANCH }))
    .filter(r => relevantRun(r, pr, CI, 'pull_request', BRANCH)));
  const attempts = prRuns.reduce((sum, r) => sum + r.run_attempt, 0);
  async function inspect(run, kind) {
    const jobs = run?.status === 'completed' ? await list(request, BASE + '/actions/runs/' + run.id + '/jobs', 'jobs', { filter: 'latest' }) : [];
    return outcome(run, jobs, kind);
  }
  const p = await inspect(latest(prRuns.filter(r => r.head_sha === pr.head.sha)), 'ci');
  let main = null, pages = null, currentMain = null;
  if (pr.merged) {
    const ref = await request('GET', BASE + '/git/ref/heads/main');
    currentMain = ref.object?.sha;
    if (!isSha(currentMain)) throw new Error('Unverified main SHA');
    const mergeSha = pr.merge_commit_sha;
    const mr = (await list(request, BASE + '/actions/workflows/prufa-ci.yml/runs', 'workflow_runs', { event: 'push', branch: 'main', head_sha: mergeSha }))
      .filter(r => relevantRun(r, pr, CI, 'push', 'main', mergeSha));
    const pg = (await list(request, BASE + '/actions/runs', 'workflow_runs', { event: 'dynamic', head_sha: mergeSha }))
      .filter(r => relevantRun(r, pr, PAGES, 'dynamic', 'main', mergeSha));
    main = await inspect(latest(uniqueRuns(mr)), 'ci');
    pages = await inspect(latest(uniqueRuns(pg)), 'pages');
  }
  const comments = await list(request, issuePath + '/comments', null);
  const repair = readRepairCount(comments, pr);
  const body = makeCheckpoint(pr, p, main, pages, attempts, repair, currentMain);
  const owned = comments.filter(c => c.user?.login === BOT && c.body?.startsWith(MARKER + '\n'));
  if (owned.length > 1) throw new Error('Multiple bot checkpoint comments; refuse duplicate write');
  if (owned.length === 1 && owned[0].body === body) return 'unchanged: no comment write';

  // Recheck identities immediately before the only write. The workflow-wide
  // concurrency group serializes writers; do not trust stale event payloads.
  const now = await request('GET', prPath);
  const freshIssue = await request('GET', issuePath);
  if (freshIssue.state !== 'open' || !eligiblePR(now) || now.head.sha !== pr.head.sha ||
      now.state !== pr.state || now.merged !== pr.merged || (pr.merged && now.merge_commit_sha !== pr.merge_commit_sha)) {
    return 'skip: PR or issue changed during reconciliation';
  }
  if (owned.length) {
    if (!validId(owned[0].id)) throw new Error('Invalid checkpoint comment ID');
    const result = await request('PATCH', BASE + '/issues/comments/' + owned[0].id, { body });
    if (result.id !== owned[0].id || result.body !== body) throw new Error('Checkpoint update not confirmed');
    return 'updated: checkpoint comment ' + result.id;
  }
  const result = await request('POST', issuePath + '/comments', { body });
  if (!validId(result.id) || result.body !== body) throw new Error('Checkpoint creation not confirmed');
  return 'created: checkpoint comment ' + result.id;
}

module.exports = { reconcile, eligiblePR, relevantRun, outcome, decision, readRepairCount, MARKER, REPO, ISSUE, VERSION, BRANCH, REQUIRED_STEPS };

if (require.main === module) {
  (async () => {
    if (process.env.GITHUB_REPOSITORY !== REPO) throw new Error('Not the pilot repo');
    const event = process.env.GITHUB_EVENT_NAME;
    if (!['workflow_run', 'workflow_dispatch'].includes(event)) throw new Error('Unsupported event');
    if (event === 'workflow_dispatch' && process.env.GITHUB_REF !== 'refs/heads/main') throw new Error('Dispatch must use main');
    const trigger = event === 'workflow_run' ? JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).workflow_run : null;
    if (event === 'workflow_run' && !trigger) throw new Error('Missing workflow_run event');
    console.log(await reconcile(api, trigger));
  })().catch(error => { console.error(error.message); process.exitCode = 1; });
}
