// Read-only remote smoke checks. Creates and revokes one session; broadcasts no transactions.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const state = JSON.parse(fs.readFileSync(path.join(root, '.runtime/demo/https-access.json'), 'utf8'));
const origin = state.origin;
if (!/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(origin)) throw Error('Invalid saved HTTPS origin');
const checks = [];
let token;
const pass = name => checks.push({name, status: 'PASS'});
async function api(route, body, headers = {}) {
  return fetch(origin + '/api' + route, {method: body === undefined ? 'GET' : 'POST', headers: {'content-type': 'application/json', ...(token ? {authorization: 'Bearer ' + token} : {}), ...headers}, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(20000)});
}
(async () => {
  assert.equal((await fetch(origin, {signal: AbortSignal.timeout(20000)})).status, 200); pass('HTTPS frontend reachable');
  assert.equal((await api('/health/ready')).status, 200); pass('HTTPS backend ready');
  assert.equal((await api('/me')).status, 401); pass('Anonymous session access rejected');
  assert.equal((await api('/wallet/network', {})).status, 401); pass('Anonymous wallet capability acquisition rejected');
  assert.equal((await fetch(origin + '/.env')).status, 404); pass('Hidden file access rejected');
  const users = JSON.parse(fs.readFileSync(path.join(root, '.runtime/demo/secrets/demo-presentation-users.json'), 'utf8'));
  const login = await api('/auth/login', {username: 'lab.sppg', password: users['lab.sppg'].password}, {'x-sppg-client': 'frontend'});
  assert.equal(login.status, 200);
  token = (await login.json()).accessToken;
  const cookie = login.headers.get('set-cookie');
  for (const flag of ['Secure', 'HttpOnly', 'SameSite=Strict']) assert(cookie.includes(flag));
  pass('Remote login and secure cookie flags');
  assert.equal((await api('/me')).status, 200); pass('Authenticated session read');
  const networkResponse = await api('/wallet/network', {});
  assert.equal(networkResponse.status, 200);
  const network = await networkResponse.json();
  assert.equal(new URL(network.rpcUrls[0]).origin, origin);
  assert.equal(BigInt(network.chainId), 20261201n); pass('MetaMask RPC uses current HTTPS origin and expected chain');
  async function rpc(method, params = [], from = origin) {
    const response = await fetch(network.rpcUrls[0], {method: 'POST', headers: {'content-type': 'application/json', Origin: from}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method, params}), signal: AbortSignal.timeout(20000)});
    return {response, body: await response.json()};
  }
  assert.equal((await rpc('eth_chainId')).body.result, network.chainId); pass('RPC chain identity reachable through tunnel');
  assert((await rpc('eth_blockNumber')).body.result); pass('Live block height reachable through tunnel');
  assert.equal((await rpc('eth_chainId', [], 'https://example.invalid')).response.status, 403); pass('Unapproved browser origin rejected');
  assert.equal((await rpc('eth_chainId', [], 'chrome-extension://' + 'a'.repeat(32))).body.result, network.chainId); pass('Extension origin allowed');
  for (const method of ['admin_peers', 'personal_unlockAccount', 'eth_sendTransaction', 'debug_traceTransaction']) {
    assert.equal((await rpc(method)).body.error.message, 'RPC_METHOD_FORBIDDEN'); pass(method + ' blocked');
  }
  const invalid = await fetch(origin + '/api/wallet-rpc/' + 'x'.repeat(43), {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: []})});
  assert.equal(invalid.status, 403); pass('Invalid RPC capability rejected');
  const preflight = await fetch(network.rpcUrls[0], {method: 'OPTIONS', headers: {Origin: origin, 'Access-Control-Request-Method': 'POST'}});
  assert.equal(preflight.status, 204); assert.equal(preflight.headers.get('access-control-allow-origin'), origin); pass('HTTPS RPC CORS preflight');
  assert.equal((await api('/auth/logout', {})).status, 200); pass('Remote session logout');
  assert.equal((await api('/me')).status, 401); pass('Logged-out session rejected');
  token = undefined;
})().then(() => {
  const result = {status: 'PASS', verifiedAt: new Date().toISOString(), origin, checks, newBlockchainTransactions: 0, externalMetaMaskExtensionTested: false};
  fs.writeFileSync(path.join(root, '.runtime/demo/https-validation.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
}).catch(error => { console.error(String(error.message).replace(/\/wallet-rpc\/[^\s"/]+/g, '/wallet-rpc/[REDACTED]')); process.exitCode = 1; }).finally(async () => { if (token) { try { await api('/auth/logout', {}); } catch {} } });
