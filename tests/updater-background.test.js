const test = require('node:test');
const assert = require('node:assert/strict');
const { create } = require('../extension/updater-background.js');

function fixture(request) {
  const stored = {};
  const calls = [];
  const reloads = [];
  const sender = { id: 'test-extension', url: 'chrome-extension://test-extension/update.html?operation=test' };
  const deps = {
    get: async () => stored, set: async (values) => Object.assign(stored, values),
    guard: async () => {}, open: async () => {},
    reload: async (value) => reloads.push(value),
    version: '3.12.56', extensionId: sender.id, pageUrl: sender.url.split('?')[0],
    request: async (...args) => { calls.push(args); return request(...args); }
  };
  const updater = create(deps);
  const advance = () => updater.advance({ operationId: stored.gldnUpdaterOperation.id }, sender);
  return { deps, stored, calls, reloads, sender, updater, advance };
}

test('update button opens progress immediately without a long runtime request', async () => {
  const f = fixture(() => { throw new Error('Must not download before progress is open'); });
  const result = await f.updater.start({ reloadWhenCurrent: true });
  assert.equal(result.pending, true);
  assert.equal(f.stored.gldnUpdaterOperation.phase, 'queued');
  assert.equal(f.calls.length, 0);
});

test('background jobs poll across short requests and reload only after verified completion', async () => {
  let reads = 0;
  const f = fixture((path) => path === '/update' || reads++ === 0
    ? { ok: true, pending: true, jobId: 'abc' }
    : { ok: true, updated: true, currentVersion: '3.12.65', latestVersion: '3.12.65' });
  await f.updater.start({ returnUrl: 'https://www.ebay.com/sh/ord', sourceTabId: 42 });
  assert.equal((await f.advance()).phase, 'updating');
  assert.equal(f.reloads.length, 0);
  assert.equal((await f.advance()).phase, 'updating');
  assert.equal((await f.advance()).phase, 'complete');
  assert.equal(f.reloads.length, 1);
  assert.equal(f.reloads[0].targetVersion, '3.12.65');
  assert.equal(f.reloads[0].sourceTabId, 42);
  assert.equal(f.calls[0][1].body.async, true);
});

test('legacy helper final response still updates and reloads', async () => {
  const f = fixture(() => ({ ok: true, updated: true, currentVersion: '3.12.65' }));
  await f.updater.start();
  assert.equal((await f.advance()).phase, 'complete');
  assert.equal(f.reloads.length, 1);
});

test('pending job survives service-worker restart without another POST', async () => {
  const f = fixture(() => ({ ok: true, pending: true, jobId: 'saved-job' }));
  await f.updater.start();
  await f.advance();
  const restarted = create(f.deps);
  await restarted.advance({ operationId: f.stored.gldnUpdaterOperation.id }, f.sender);
  assert.equal(f.calls.filter(([path]) => path === '/update').length, 1);
  assert.match(f.calls[1][0], /jobId=saved-job/);
});

test('interrupted start recovers the helper-owned job instead of repeating the download', async () => {
  const f = fixture(() => ({ ok: true, pending: true, jobId: 'recovered' }));
  await f.updater.start();
  f.stored.gldnUpdaterOperation.phase = 'starting';
  assert.equal((await f.advance()).jobId, 'recovered');
  assert.equal(f.calls[0][0], '/update/status');
});

test('transient connection errors keep the job available for checking again', async () => {
  const f = fixture(() => { throw new Error('Network temporarily unavailable'); });
  await f.updater.start();
  f.stored.gldnUpdaterOperation.phase = 'updating';
  f.stored.gldnUpdaterOperation.jobId = 'saved-job';
  const result = await f.advance();
  assert.equal(result.phase, 'updating');
  assert.match(result.error, /temporarily/);
  assert.equal(f.reloads.length, 0);
});

test('checksum and helper failures never reload or report success', async () => {
  const f = fixture(() => { throw Object.assign(new Error('Release checksum verification failed'), { updaterResponse: true }); });
  await f.updater.start();
  assert.equal((await f.advance()).phase, 'error');
  assert.equal(f.reloads.length, 0);
});

test('missing confirmed version is an error, not a successful update', async () => {
  const f = fixture(() => ({ ok: true, updated: true }));
  await f.updater.start();
  assert.equal((await f.advance()).phase, 'error');
  assert.equal(f.reloads.length, 0);
});

test('a rejected runtime reload is not reported as a completed update', async () => {
  const f = fixture(() => ({ ok: true, updated: true, currentVersion: '3.12.65' }));
  f.deps.reload = async () => { throw new Error('Reload blocked by an active review'); };
  await f.updater.start();
  const result = await f.advance();
  assert.equal(result.phase, 'error');
  assert.match(result.error, /Reload blocked/);
});

test('the verified result reopens once after Chrome closes extension tabs during reload', async () => {
  const f = fixture(() => ({ ok: true, updated: true, currentVersion: '3.12.65' }));
  await f.updater.start();
  await f.advance();
  f.deps.version = '3.12.65';
  let opens = 0;
  f.deps.open = async () => { opens++; };
  const restarted = create(f.deps);
  await restarted.resume();
  await restarted.resume();
  assert.equal(opens, 1);
  assert.equal(f.stored.gldnUpdaterOperation.loadedVersion, '3.12.65');
});

test('concurrent checks and repeated clicks reuse the same operation', async () => {
  const f = fixture(() => ({ ok: true, pending: true, jobId: 'one' }));
  await Promise.all([f.updater.start(), f.updater.start()]);
  const id = f.stored.gldnUpdaterOperation.id;
  await Promise.all([f.advance(), f.advance()]);
  assert.equal(f.calls.length, 1);
  await f.updater.start();
  assert.equal(f.stored.gldnUpdaterOperation.id, id);
});

test('untrusted pages and obsolete operation IDs cannot continue an update', async () => {
  const f = fixture(() => ({}));
  await f.updater.start();
  await assert.rejects(f.updater.advance({ operationId: f.stored.gldnUpdaterOperation.id }, { id: f.sender.id, url: 'https://www.ebay.com' }), /Only the GLDN/);
  await assert.rejects(f.updater.advance({ operationId: 'obsolete' }, f.sender), /no longer current/);
  assert.equal(f.calls.length, 0);
});
