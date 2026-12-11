const operationId = new URLSearchParams(location.search).get('operation');
const heading = document.getElementById('heading');
const status = document.getElementById('status');
const error = document.getElementById('error');
const progress = document.getElementById('progress');
const retry = document.getElementById('retry');
const repair = document.getElementById('repair');
document.getElementById('version').textContent = `v${chrome.runtime.getManifest().version}`;
let busy = false;
let timer;

function request() {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('The helper has not answered yet. Check again or run the latest GLDN Setup.')), 210000);
    chrome.runtime.sendMessage({ type: 'advanceExtensionUpdate', operationId }, (result) => {
      clearTimeout(timeout);
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else if (!result?.ok) reject(new Error(result?.error || 'The update could not be checked.'));
      else resolve(result);
    });
  });
}

async function check() {
  if (busy) return;
  busy = true;
  retry.hidden = true;
  clearTimeout(timer);
  try {
    const result = await request();
    error.hidden = !result.error;
    error.textContent = result.error || '';
    repair.hidden = !result.error;
    if (result.phase === 'complete') {
      progress.value = 1;
      progress.max = 1;
      const runningVersion = chrome.runtime.getManifest().version;
      const loaded = runningVersion === result.diskVersion;
      heading.textContent = loaded ? `Updated to v${result.diskVersion}` : `Verified v${result.diskVersion}`;
      status.textContent = loaded ? 'The latest verified files are installed and loaded. Refresh open marketplace tabs to load the new controls.' : 'Verified files installed. Reloading GLDN Ops...';
      if (!loaded) timer = setTimeout(() => location.reload(), 2000);
    } else if (result.phase === 'error') {
      progress.hidden = true;
      heading.textContent = 'Update needs attention';
      status.textContent = 'Run the latest GLDN Setup to repair the helper, then use Update & Reload again. Your saved profile settings are kept.';
      repair.hidden = false;
    } else {
      heading.textContent = 'Downloading and verifying';
      status.textContent = 'The update is running on this computer. Waiting for the verified installed version...';
      timer = setTimeout(check, result.error ? 3000 : 1000);
    }
  } catch (failure) {
    heading.textContent = 'Checking update status';
    error.textContent = failure.message;
    error.hidden = false;
    retry.hidden = false;
    repair.hidden = false;
  } finally { busy = false; }
}
retry.addEventListener('click', check);
check();
