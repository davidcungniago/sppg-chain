// Temporary HTTPS for the existing demo; never initializes or deletes chain/database data.
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const stateFile = path.join(root, '.runtime', 'demo', 'https-access.json');
const composeFiles = ['compose.yaml', ...(fs.existsSync(path.join(root, 'compose.override.yaml')) ? ['compose.override.yaml'] : []), 'compose.https.yaml'];
const base = ['compose', ...composeFiles.flatMap(file => ['-f', file])];
let origin = '';
function docker(args, capture = false) {
  const result = spawnSync('docker', [...base, ...args], {cwd: root, env: {...process.env, SPPG_PUBLIC_ORIGIN: origin}, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit'});
  if (result.error || result.status !== 0) throw Error('Docker command failed: ' + args.slice(0, 3).join(' '));
  return (result.stdout || '') + (result.stderr || '');
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function ready(url) {
  for (let attempt = 0; attempt < 24; attempt++) {
    try {
      const response = await fetch(url, {signal: AbortSignal.timeout(10000)});
      if (response.ok) return;
    } catch {}
    await wait(2500);
  }
  throw Error('Readiness check failed: ' + url + '. Inspect docker compose logs; no data was reset.');
}
(async () => {
  const action = process.argv.slice(2).find(value => !value.startsWith('--')) || 'start';
  if (!['start', 'stop', 'status'].includes(action)) throw Error('Usage: node scripts/demo-https.cjs [start|stop|status] [--build]');
  if (action === 'status') {
    const id = docker(['ps', '--status', 'running', '-q', 'tunnel'], true).trim();
    console.log(JSON.stringify({running: Boolean(id), ...(fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {})}, null, 2));
    return;
  }
  if (action === 'stop') {
    docker(['stop', 'tunnel']);
    docker(['up', '-d', '--no-deps', '--wait', 'backend', 'frontend']);
    if (fs.existsSync(stateFile)) fs.unlinkSync(stateFile);
    console.log('HTTPS tunnel stopped. Local demo: http://127.0.0.1:5283');
    return;
  }
  if (!fs.existsSync(path.join(root, '.runtime', 'demo', 'compose.json'))) throw Error('Initialize the local demo first; see README.md.');
  // Retain the current URL when rerun. A stopped tunnel needs a new URL and new wallet RPC.
  const running = docker(['ps', '--status', 'running', '-q', 'tunnel'], true).trim();
  if (running && fs.existsSync(stateFile)) origin = JSON.parse(fs.readFileSync(stateFile, 'utf8')).origin;
  if (process.argv.includes('--build')) docker(['build', 'backend']);
  if (!running) docker(['up', '-d', '--no-deps', '--force-recreate', 'tunnel']);
  if (!origin) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const logs = docker(['logs', '--no-color', '--tail', '150', 'tunnel'], true);
      const match = logs.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/);
      if (match) { origin = match[0]; break; }
      await wait(2000);
    }
  }
  if (!origin || !/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(origin)) throw Error('Tunnel did not supply a valid HTTPS URL. Inspect tunnel logs.');
  // This only recreates the application containers. Existing validators, volumes and limits stay intact.
  docker(['up', '-d', '--no-deps', '--wait', 'backend', 'frontend']);
  await ready(origin + '/api/health/ready');
  await ready(origin + '/');
  fs.writeFileSync(stateFile, JSON.stringify({origin, verifiedAt: new Date().toISOString(), temporary: true}, null, 2) + '\n');
  console.log('\nHTTPS ready: ' + origin + '\nKeep Docker, this laptop and its internet connection running.\nShare credentials privately. Configure MetaMask from this HTTPS site, not localhost.');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
