const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const output = path.join(root, '.test-tmp', 'updater-v3.12.65');
fs.mkdirSync(output, { recursive: true });
const fixture = fs.mkdtempSync(path.join(output, 'extension-'));
fs.mkdirSync(path.join(fixture, 'icons'));
for (const file of ['updater-background.js', 'update.html', 'update.css', 'update.js', 'icons/icon48.png']) {
  fs.copyFileSync(path.join(root, 'extension', file), path.join(fixture, file));
}
function manifest(version) { fs.writeFileSync(path.join(fixture, 'manifest.json'), JSON.stringify({ manifest_version: 3, name: 'GLDN isolated updater fixture', version, permissions: ['storage', 'tabs'], background: { service_worker: 'background.js' } })); }
fs.writeFileSync(path.join(fixture, 'background.js'), `
  importScripts('updater-background.js');
  globalThis.posts = 0; globalThis.polls = 0; globalThis.reloads = []; globalThis.fail = false;
  globalThis.updater = GLDN_UPDATER_BACKGROUND.create({
    get: keys => chrome.storage.local.get(keys), set: values => chrome.storage.local.set(values),
    guard: async () => {}, open: page => chrome.tabs.create({url: chrome.runtime.getURL(page)}),
    version: chrome.runtime.getManifest().version, extensionId: chrome.runtime.id, pageUrl: chrome.runtime.getURL('update.html'),
    reload: async state => {reloads.push(state); await chrome.storage.local.set({verifiedReloads:reloads.length}); setTimeout(()=>chrome.runtime.reload(),350);},
    request: async path => {
      if (fail) throw Object.assign(new Error('Release checksum verification failed. No extension files were changed.'), {updaterResponse:true});
      if (path === '/update') {posts++; return {ok:true,pending:true,jobId:'fixture'};}
      polls++; return polls < 3 ? {ok:true,pending:true,jobId:'fixture'} : {ok:true,updated:true,currentVersion:'3.12.65'};
    }
  });
  chrome.runtime.onMessage.addListener((message,sender,respond) => {
    if(message.type === 'fixtureFailStart') {fail=true; updater.start().then(respond); return true;}
    if(message.type !== 'advanceExtensionUpdate') return;
    updater.advance(message,sender).then(respond).catch(e=>respond({ok:false,error:e.message})); return true;
  });
  chrome.runtime.onInstalled.addListener(() => {});
  updater.resume();
`);
(async () => {
  const results = [];
  for (const viewport of [{ width: 1366, height: 900 }, { width: 390, height: 844 }]) {
    manifest('3.12.56');
    const context = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(output, 'profile-')), {
      channel: 'chromium', headless: true, viewport,
      args: ['--disable-extensions-except=' + fixture, '--load-extension=' + fixture]
    });
    try {
      let [worker] = context.serviceWorkers();
      if (!worker) worker = await context.waitForEvent('serviceworker');
      const settings = await context.newPage();
      await settings.goto('chrome://extensions/');
      await settings.locator('extensions-toolbar #devMode').click();
      await settings.close();
      await worker.evaluate(() => updater.start({ reloadWhenCurrent: true }));
      let page;
      for (let i = 0; i < 100 && !page; i++) {
        page = context.pages().find(p => p.url().includes('/update.html?'));
        if (!page) await new Promise(resolve => setTimeout(resolve, 50));
      }
      assert.ok(page);
      await page.getByRole('heading', { name: 'Downloading and verifying' }).waitFor();
      assert.equal(await page.locator('#version').textContent(), 'v3.12.56');
      await page.screenshot({ path: path.join(output, `pending-${viewport.width}.png`), fullPage: true });
      // Simulate the verified helper's on-disk replacement, then let the extension really reload.
      const reopened = context.waitForEvent('page', { timeout: 15000 });
      reopened.catch(() => {});
      manifest('3.12.65');
      await page.waitForEvent('close', { timeout: 15000 });
      page = await reopened;
      await page.getByRole('heading', { name: 'Updated to v3.12.65' }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.equal(await page.locator('img').evaluate(img => img.complete && img.naturalWidth > 0), true);
      assert.equal(await page.locator('#version').textContent(), 'v3.12.65');
      assert.equal(await page.evaluate(async () => (await chrome.storage.local.get('verifiedReloads')).verifiedReloads), 1);
      await page.reload();
      await page.getByRole('heading', { name: 'Updated to v3.12.65' }).waitFor();
      await page.screenshot({ path: path.join(output, `complete-${viewport.width}.png`), fullPage: true });
      const failureOpen = context.waitForEvent('page', { timeout: 15000 });
      await page.evaluate(() => chrome.runtime.sendMessage({ type: 'fixtureFailStart' }));
      const failedPage = await failureOpen;
      await failedPage.getByRole('heading', { name: 'Update needs attention' }).waitFor();
      assert.equal(await failedPage.getByRole('link', { name: 'Download GLDN Setup' }).isVisible(), true);
      assert.equal(await failedPage.evaluate(async () => (await chrome.storage.local.get('verifiedReloads')).verifiedReloads), 1);
      assert.equal(await failedPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await failedPage.screenshot({ path: path.join(output, `recovery-${viewport.width}.png`), fullPage: true });
      results.push({ viewport, fromVersion: '3.12.56', loadedVersion: '3.12.65', realRuntimeReload: true, persistentProgress: true, reloadOnlyAfterVerification: true, recoveryLink: true, marketplaceActions: 0 });
      console.log(JSON.stringify(results.at(-1)));
    } catch (error) {
      console.error('Fixture state', {pages: context.pages().map(p=>p.url()), workers: context.serviceWorkers().map(w=>w.url())});
      const diagnostic = await context.newPage();
      await diagnostic.goto('chrome://extensions/');
      await diagnostic.screenshot({path:path.join(output,'reload-diagnostic.png'),fullPage:true});
      console.error(await diagnostic.locator('extensions-item').allTextContents());
      throw error;
    } finally { await context.close(); }
  }
  fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify({ scope: 'Isolated real-extension Chromium; simulated helper responses', results }, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
