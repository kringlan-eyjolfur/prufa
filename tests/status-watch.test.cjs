'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { reconcile, MARKER, REPO, ISSUE, VERSION, BRANCH, REQUIRED_STEPS } = require('../scripts/status-watch.cjs');

const BASE = 'repos/' + REPO;
const A = 'a'.repeat(40), B = 'b'.repeat(40), M = 'c'.repeat(40), OLD = 'd'.repeat(40);
const AT = '2027-01-02T01:00:00Z';
const LATER = '2027-01-02T01:01:00Z';

function run(id, overrides = {}) {
  return { id, name: 'Prufa CI', event: 'pull_request', head_branch: BRANCH, head_sha: A,
    head_repository: { full_name: REPO }, repository: { full_name: REPO }, pull_requests: [],
    created_at: AT, updated_at: LATER, run_attempt: 1, status: 'completed', conclusion: 'success', ...overrides };
}
function job(r, name = 'browser', overrides = {}) {
  const id = r.id * 10 + (name === 'deploy' ? 3 : name === 'report-build-status' ? 2 : 1);
  return { id, name, head_sha: r.head_sha, status: 'completed', conclusion: 'success',
    check_run_url: 'https://api.github.com/' + BASE + '/check-runs/' + id,
    steps: REQUIRED_STEPS.map(name => ({ name, status: 'completed', conclusion: 'success' })), ...overrides };
}
function repair(pr, count, user = 'kringlan-eyjolfur', head = pr.head.sha) {
  return { id: 1, user: { login: user }, body: '<!-- prufa-repairs:v1 pr=' + pr.number + ' head=' + head + ' count=' + count + ' -->', created_at: AT, updated_at: AT };
}
function fixture() {
  const pr = { number: 31, body: 'Refs #29', state: 'open', merged: false, created_at: AT, merge_commit_sha: null,
    head: { ref: BRANCH, sha: A, repo: { full_name: REPO } }, base: { ref: 'main', repo: { full_name: REPO } } };
  const initial = run(101);
  const data = { pr, issue: { state: 'open' }, main: OLD, runs: [initial], jobs: { 101: [job(initial)] }, comments: [repair(pr, 0)],
    writes: [], requests: [], changeOnRecheck: false, prReads: 0 };
  async function api(method, path, payload) {
    data.requests.push({ method, path });
    const u = new URL('https://api.github.com/' + path);
    const p = u.pathname.slice(1);
    if (method === 'GET') {
      if (p === BASE + '/issues/29') return structuredClone(data.issue);
      if (p === BASE + '/pulls') return [structuredClone(data.pr)];
      if (p === BASE + '/pulls/31') {
        data.prReads++;
        const recent = structuredClone(data.pr);
        if (data.changeOnRecheck && data.prReads > 1) recent.head.sha = B;
        return recent;
      }
      if (p === BASE + '/git/ref/heads/main') return { object: { sha: data.main } };
      if (p.endsWith('/runs') && p.includes('/actions/')) return { workflow_runs: structuredClone(data.runs) };
      if (p.endsWith('/jobs')) {
        const id = Number(p.split('/').at(-2));
        return { jobs: structuredClone(data.jobs[id] || []) };
      }
      if (p === BASE + '/issues/29/comments') return structuredClone(data.comments);
    }
    if (method === 'POST' && p === BASE + '/issues/29/comments') {
      const comment = { id: 1000 + data.comments.length, body: payload.body, user: { login: 'github-actions[bot]' } };
      data.comments.push(comment); data.writes.push(method); return structuredClone(comment);
    }
    if (method === 'PATCH' && p.startsWith(BASE + '/issues/comments/')) {
      const c = data.comments.find(c => c.id === Number(p.split('/').at(-1)));
      assert.equal(c.user.login, 'github-actions[bot]');
      c.body = payload.body; data.writes.push(method); return structuredClone(c);
    }
    throw new Error('Unexpected API operation ' + method + ' ' + p);
  }
  return { data, api, checkpoint: () => data.comments.find(c => c.body.startsWith(MARKER))?.body };
}

test('PASS: exact PR, required checks, one bot checkpoint and unchanged duplicate', async () => {
  const { data, api, checkpoint } = fixture();
  assert.match(await reconcile(api, data.runs[0]), /^created:/);
  assert.match(checkpoint(), /\*\*Staða: CI PASS\*\*/);
  assert.match(checkpoint(), /101.*attempt 1/);
  assert.match(checkpoint(), /1\/4.*0\/2/);
  assert.equal(await reconcile(api, data.runs[0]), 'unchanged: no comment write');
  assert.deepEqual(data.writes, ['POST']);
});

test('real new outcome updates existing comment, failure includes job and step', async () => {
  const { data, api, checkpoint } = fixture();
  await reconcile(api);
  const failed = run(102, { conclusion: 'failure', updated_at: '2027-01-02T01:02:00Z' });
  data.runs.push(failed);
  data.jobs[102] = [job(failed, 'browser', { conclusion: 'failure', steps: [{ name: 'Verify static site in Edge', conclusion: 'failure' }] })];
  assert.match(await reconcile(api, failed), /^updated:/);
  assert.match(checkpoint(), /Staða: CI FAIL/);
  assert.match(checkpoint(), /Verify static site in Edge/);
  assert.match(checkpoint(), /2\/4/);
  assert.equal(data.comments.filter(c => c.body.startsWith(MARKER)).length, 1);
  assert.deepEqual(data.writes, ['POST', 'PATCH']);
});

test('new head cannot inherit old PASS, stale event ignored, then exact new run PASS', async () => {
  const { data, api, checkpoint } = fixture();
  await reconcile(api);
  data.pr.head.sha = B;
  assert.equal(await reconcile(api, data.runs[0]), 'skip: unrelated or stale workflow event');
  await reconcile(api);
  assert.match(checkpoint(), /Staða: WAITING_CI/);
  assert.doesNotMatch(checkpoint(), /PR CI \| PASS/);
  const fresh = run(102, { head_sha: B });
  data.runs.push(fresh); data.jobs[102] = [job(fresh)];
  data.comments.push({ ...repair(data.pr, 1), id: 2 });
  await reconcile(api, fresh);
  assert.match(checkpoint(), /Staða: CI PASS/);
  assert.match(checkpoint(), /2\/4.*1\/2/);
});

test('queued latest run is waiting, not old completed PASS', async () => {
  const { data, api, checkpoint } = fixture();
  data.runs.push(run(102, { status: 'in_progress', conclusion: null }));
  await reconcile(api);
  assert.match(checkpoint(), /Staða: WAITING_CI/);
  assert.match(checkpoint(), /102.*attempt 1/);
});

test('fourth failed CI attempt BLOCKED, duplicates not counted, fifth breach BLOCKED', async () => {
  const { data, api, checkpoint } = fixture();
  const failed = run(101, { run_attempt: 4, conclusion: 'failure' });
  data.runs = [run(101), failed, failed];
  data.jobs[101] = [job(failed, 'browser', { conclusion: 'failure' })];
  await reconcile(api);
  assert.match(checkpoint(), /Staða: BLOCKED/);
  assert.match(checkpoint(), /4\/4/);
  assert.match(checkpoint(), /CI\/lagfæringarþak náð/);
  data.runs.push(run(102));
  data.jobs[102] = [job(data.runs.at(-1))];
  await reconcile(api);
  assert.match(checkpoint(), /5\/4/);
  assert.match(checkpoint(), /CI-þak 4 farið yfir/);
});

test('two comparable repairs BLOCKED only from trusted exact head marker', async () => {
  const { data, api, checkpoint } = fixture();
  data.runs[0].conclusion = 'failure';
  data.jobs[101][0].conclusion = 'failure';
  data.comments.push({ ...repair(data.pr, 2, 'untrusted'), id: 2 });
  await reconcile(api);
  assert.match(checkpoint(), /Staða: CI FAIL/);
  assert.match(checkpoint(), /0\/2/);
  data.comments.push({ ...repair(data.pr, 2, 'kringlan-eyjolfur', B), id: 3 });
  assert.equal(await reconcile(api), 'unchanged: no comment write');
  data.comments.push({ ...repair(data.pr, 2), id: 4 });
  await reconcile(api);
  assert.match(checkpoint(), /Staða: BLOCKED/);
  assert.match(checkpoint(), /2\/2/);
});

test('green run without correct required check/job evidence is blocked', async () => {
  const { data, api, checkpoint } = fixture();
  data.jobs[101][0].head_sha = B;
  await reconcile(api);
  assert.match(checkpoint(), /Staða: BLOCKED/);
  assert.match(checkpoint(), /UNVERIFIED/);
  data.jobs[101][0].head_sha = A;
  data.jobs[101][0].steps = [];
  await reconcile(api);
  assert.match(checkpoint(), /Skyldupróf ekki öll staðfest/);
});

test('main CI, Pages and PR CI tracked separately, only exact merge SHA, never DONE', async () => {
  const { data, api, checkpoint } = fixture();
  data.pr.state = 'closed'; data.pr.merged = true; data.pr.merge_commit_sha = M; data.pr.merged_at = LATER; data.main = M;
  const old = run(103, { event: 'push', head_branch: 'main', head_sha: OLD });
  data.runs.push(old); data.jobs[103] = [job(old)];
  await reconcile(api);
  assert.match(checkpoint(), /Main CI \| WAITING_CI/);
  const main = run(104, { event: 'push', head_branch: 'main', head_sha: M });
  data.runs.push(main); data.jobs[104] = [job(main)];
  await reconcile(api, main);
  assert.match(checkpoint(), /Main CI \| PASS/);
  assert.match(checkpoint(), /Pages deploy \| WAITING_CI/);
  const pages = run(105, { event: 'dynamic', name: 'pages build and deployment', head_branch: 'main', head_sha: M });
  data.runs.push(pages); data.jobs[105] = ['build', 'report-build-status', 'deploy'].map(n => job(pages, n));
  await reconcile(api, pages);
  assert.match(checkpoint(), /Staða: MERGE\/RELEASE/);
  assert.match(checkpoint(), /Pages deploy \| PASS/);
  assert.doesNotMatch(checkpoint(), /Staða: DONE/);
  assert.match(checkpoint(), /lifandi v0.30/);
  assert.equal(await reconcile(api, main), 'unchanged: no comment write');
  assert.equal(data.comments.filter(c => c.body.startsWith(MARKER)).length, 1);
});

test('untrusted fork, unrelated PR, closed issue and changing head fail closed', async () => {
  const { data, api } = fixture();
  assert.equal(await reconcile(api, run(101, { head_repository: { full_name: 'outside/prufa' } })), 'skip: unrelated or stale workflow event');
  data.pr.body = 'Refs #99';
  assert.equal(await reconcile(api), 'skip: PR outside pilot scope');
  data.pr.body = 'Refs #29';
  data.issue.state = 'closed';
  assert.equal(await reconcile(api), 'skip: pilot issue not open');
  data.issue.state = 'open'; data.prReads = 0; data.changeOnRecheck = true;
  assert.equal(await reconcile(api), 'skip: PR or issue changed during reconciliation');
  assert.deepEqual(data.writes, []);
});

test('concurrent workflow events are serialized and coalesced; human comments never edited', async () => {
  const workflow = fs.readFileSync('.github/workflows/status-watch.yml', 'utf8');
  assert.match(workflow, /concurrency:\s*\n\s*group: prufa-status-watch-issue-29\s*\n\s*cancel-in-progress: false/);
  assert.match(workflow, /ref: \$\{\{ github.sha \}\}/);
  assert.match(workflow, /issues: write/);
  assert.doesNotMatch(workflow, /(?:pull-requests|contents|actions|pages): write|pull_request_target/);
  const { data, api } = fixture();
  data.comments.push({ id: 2, user: { login: 'untrusted' }, body: MARKER + '\nnot bot data' });
  // Model serial execution of two delivered events under the same concurrency group.
  await reconcile(api);
  assert.equal(await reconcile(api), 'unchanged: no comment write');
  assert.deepEqual(data.writes, ['POST']);
  assert.equal(data.comments.find(c => c.id === 2).body, MARKER + '\nnot bot data');
});

test('v0.30 is isolated from v0.29 branch, Issue and marker; only current checkpoint is written', async () => {
  assert.equal(ISSUE, 29);
  assert.equal(VERSION, 'v0.30');
  assert.equal(BRANCH, 'codex/prufa-v0.30');
  assert.equal(MARKER, '<!-- prufa-status-watch:v0.30 issue:29 -->');
  const workflow = fs.readFileSync('.github/workflows/status-watch.yml', 'utf8');
  assert.match(workflow, /branches: \[main, codex\/prufa-v0\.30\]/);
  assert.match(workflow, /Reconcile Issue 29/);
  assert.doesNotMatch(workflow, /v0\.29|issue-28|Issue 28/);
  const { data, api, checkpoint } = fixture();
  const previous = { id: 999, user: { login: 'github-actions[bot]' },
    body: '<!-- prufa-status-watch:v0.29 issue:28 -->\nPrevious checkpoint' };
  data.comments.push(previous);
  const oldBranch = run(100, { head_branch: 'codex/prufa-v0.29' });
  data.runs.push(oldBranch);
  assert.equal(await reconcile(api, oldBranch), 'skip: unrelated or stale workflow event');
  data.pr.body = 'Refs #28';
  assert.equal(await reconcile(api), 'skip: PR outside pilot scope');
  data.pr.body = 'Refs #29';
  assert.match(await reconcile(api, data.runs[0]), /^created:/);
  assert.match(checkpoint(), /Issue #29/);
  assert.match(checkpoint(), /1\/4/);
  assert.equal(await reconcile(api, data.runs[0]), 'unchanged: no comment write');
  assert.deepEqual(data.writes, ['POST']);
  assert.equal(data.comments.find(c => c.id === 999).body, previous.body);
  assert.equal(data.requests.some(r => r.path.includes('/issues/28')), false);
  assert.equal(data.requests.filter(r => r.method !== 'GET').every(r =>
    r.method === 'POST' && r.path === BASE + '/issues/29/comments'), true);
});
