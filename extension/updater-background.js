(function (root) {
  function create(deps) {
    const key = 'gldnUpdaterOperation';
    let running = null;
    let opening = null;
    const active = (state) => state && ['queued', 'starting', 'updating'].includes(state.phase);
    const save = async (state) => { await deps.set({ [key]: state }); return state; };
    const read = async () => (await deps.get([key]))[key];

    async function start(message = {}, sender = {}) {
      if (opening) return opening;
      opening = (async () => {
        await deps.guard('Updating GLDN Ops');
        let state = await read();
        if (!active(state) || Date.now() - state.startedAt > 600000) {
          state = await save({
            id: crypto.randomUUID(), phase: 'queued', startedAt: Date.now(),
            runtimeVersion: deps.version, returnUrl: String(message.returnUrl || ''),
            sourceTabId: Number.isInteger(message.sourceTabId) ? message.sourceTabId : sender.tab?.id,
            sourceTabUrl: String(sender.tab?.url || ''), reloadWhenCurrent: message.reloadWhenCurrent === true
          });
        }
        await deps.open(`update.html?operation=${encodeURIComponent(state.id)}`);
        return { ok: true, pending: true, message: 'Update progress opened in a separate GLDN tab.' };
      })();
      try { return await opening; } finally { opening = null; }
    }

    async function advance(message, sender) {
      if (sender?.id !== deps.extensionId || String(sender?.url || '').split('?')[0] !== deps.pageUrl) {
        throw new Error('Only the GLDN update screen can continue this update.');
      }
      if (running) return running;
      running = (async () => {
        let state = await read();
        if (!state || state.id !== message.operationId) throw new Error('This update screen is no longer current.');
        if (state.phase === 'complete' || state.phase === 'error') return { ok: true, ...state };
        try {
          if (Date.now() - state.startedAt > 600000) throw Object.assign(new Error('The update has not finished after ten minutes. Run the latest GLDN Setup to repair this computer\'s helper.'), { updaterResponse: true });
          let result;
          if (state.phase === 'queued') {
            await deps.guard('Updating GLDN Ops');
            state = await save({ ...state, phase: 'starting' });
            result = await deps.request('/update', { method: 'POST', body: { async: true }, timeoutMs: 180000 });
          } else {
            // A helper-owned job survives a closed popup or service-worker restart.
            result = await deps.request(`/update/status${state.jobId ? `?jobId=${encodeURIComponent(state.jobId)}` : ''}`, { timeoutMs: 10000 });
          }
          if (result.pending) {
            state = await save({ ...state, phase: 'updating', jobId: result.jobId, error: '' });
            return { ok: true, ...state };
          }
          const diskVersion = String(result.currentVersion || result.diskVersion || '');
          if (!/^\d+\.\d+\.\d+(?:\.\d+)?$/.test(diskVersion)) {
            throw Object.assign(new Error('The helper did not confirm a verified installed version. Run the latest GLDN Setup.'), { updaterResponse: true });
          }
          const reload = result.updated || diskVersion !== deps.version || state.reloadWhenCurrent;
          if (reload) await deps.guard('Reloading GLDN Ops');
          state = await save({ ...state, phase: 'complete', diskVersion, latestVersion: result.latestVersion || diskVersion, error: '', completedAt: Date.now(), reopenAfterReload: Boolean(reload) });
          if (reload) await deps.reload({ ...state, reason: 'verified-update', targetVersion: diskVersion });
          return { ok: true, ...state, reloading: Boolean(reload) };
        } catch (error) {
          state = await save({ ...state, phase: error.updaterResponse || ['queued', 'complete'].includes(state.phase) ? 'error' : state.phase, error: error.message || String(error) });
          return { ok: true, ...state };
        }
      })();
      try { return await running; } finally { running = null; }
    }

    async function resume() {
      const state = await read();
      if (state?.phase !== 'complete' || !state.reopenAfterReload) return;
      if (deps.version === state.runtimeVersion && deps.version !== state.diskVersion) return;
      const loaded = deps.version === state.diskVersion;
      await save({ ...state, reopenAfterReload: false, loadedVersion: deps.version,
        phase: loaded ? 'complete' : 'error',
        error: loaded ? '' : `Verified files are v${state.diskVersion}, but this Chrome profile loaded v${deps.version}. Check its loaded extension folder.` });
      await deps.open(`update.html?operation=${encodeURIComponent(state.id)}`);
    }
    return { start, advance, resume };
  }
  root.GLDN_UPDATER_BACKGROUND = { create };
  if (typeof module !== 'undefined') module.exports = { create };
})(globalThis);
