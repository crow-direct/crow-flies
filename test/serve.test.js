// The three routes and the page, over real HTTP on this computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { server } from '../server/serve.js';
import { forkAt, priceOf } from '../web/glide/offers.js';

test('a flight from the first request to the settled deal', async (t) => {
  const s = server(); await new Promise((r) => s.listen(0, '127.0.0.1', r)); t.after(() => { s.closeAllConnections(); s.close(); });
  const at = `http://127.0.0.1:${s.address().port}`, post = (path, body, type = 'application/json') => fetch(at + path, { method: 'POST', headers: { 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  const a = await (await post('/api/flight', {})).json(), o = forkAt(a.seed, 1)[0], pay = priceOf(o), r = await (await post('/api/flight/land', { id: a.id, log: [[1, o.side, pay, 1, 1], ['extra', 0, 0]] })).json();
  assert.equal(r.state, 'Settled'); assert.equal(r.split.crow.coins, pay); assert.equal(r.split.crow.coins + r.split.city.coins, r.hold.coins); assert.deepEqual(await (await fetch(`${at}/api/flight/${a.id}`)).json(), r);
  assert.equal((await fetch(`${at}/api/flight`)).status, 405); assert.equal((await post('/api/flight', {}, 'text/plain')).status, 415); assert.equal((await post('/api/flight/land', 'x')).status, 400); assert.equal((await post('/api/flight/land', { id: a.id, log: 'x'.repeat(9000) })).status, 413); assert.equal((await fetch(`${at}/api/flight/GAME-2222-2222-2`)).status, 404);
});
test('the page is served, and nothing outside its folder', async (t) => {
  const s = server(); await new Promise((r) => s.listen(0, '127.0.0.1', r)); t.after(() => { s.closeAllConnections(); s.close(); }); const at = `http://127.0.0.1:${s.address().port}`, get = async (p) => (await fetch(at + p)).status;
  assert.deepEqual([await get('/'), await get('/page.js'), await get('/glide/ride.js'), await get('/glide/flight.css')], [200, 200, 200, 200]); assert.deepEqual([await get('/deal/GAME-2222-2222-2'), await get('/deal.css'), await get('/deal/../package.json'), await get('/deal/x.js')], [200, 200, 404, 404]); assert.deepEqual([await get('/../package.json'), await get('/%2e%2e/package.json'), await get('/glide/../../package.json'), await get('/nothing.js'), await get('/.data')], [404, 404, 404, 404, 404]);
});
