// One Crow deal for each flight: from take-off to the signed split, against the stand-in, and never over a network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { recoverTypedDataAddress } from 'viem';
import { addUp, Flights, HOLD, LIMITS } from '../server/nonstop.js';
import { STAND_IN, standIn } from '../server/standin.js';
import { newGameId } from '../server/ids.js';
import { extraMost, forkAt, levelOf, priceOf } from '../web/glide/offers.js';
import { against, tables } from '../tools/caps.js';

// Whoever asks the network here fails the test, also when something catches the error.
let outside = 0; globalThis.fetch = async (url) => { outside++; throw new Error(`a real call to ${url}`); };
test.after(() => assert.equal(outside, 0, 'something asked the network'));

const MINUTE = 60_000, DAY = 86_400_000;
// The Worker's storage, on a database in memory, with a clock that rings only when the test says so.
function storageOf() {
  const db = new DatabaseSync(':memory:'), s = { db, at: null, setAlarm: async (t) => { s.at = t; } };
  s.sql = { exec(q, ...a) { if (!a.length && /;\s*\S/.test(q)) { db.exec(q); return { toArray: () => [] }; } const p = db.prepare(q), rows = /^\s*SELECT/i.test(q) ? p.all(...a).map((r) => ({ ...r })) : (p.run(...a), []); return { toArray: () => rows }; } };
  return s;
}
const flightsOf = (env = {}, net) => { const s = storageOf(); return { s, f: new Flights(s, env, net) }; };
const ok = (r) => { assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body; };
const cash = (s, who) => BigInt(JSON.parse(s.db.prepare('SELECT v FROM standin WHERE k = ?').get(`cash ${who}`).v));
const DOLLAR = 1_000_000n, COIN = DOLLAR / 10n, GRANT = 1_000_000n * DOLLAR;
// A flight that takes the dearer offer at every fork, says no where `no` says so, and misses where `miss` says so.
function fly(seed, forks, { no = () => false, miss = () => false, extra = [0, 0] } = {}) {
  let noes = 0; const log = [], jobs = [0];
  for (let n = 1; n <= forks; n++) { jobs.push(jobs[n - 1] + (no(n) ? 0 : 1)); if (no(n)) { noes++; log.push([n, 0, 0, 0, 0]); continue; } const o = forkAt(seed, n, levelOf(n, jobs[Math.max(0, n - 3)])).sort((a, b) => b.pay - a.pay)[0]; log.push([n, o.side, priceOf(o, noes), miss(n) ? 0 : 1, 0]); noes = 0; }
  return [...log, ['extra', ...extra]];
}
const sum = (log) => log.slice(0, -1).reduce((a, r) => a + r[2] * r[3], 0) + log.at(-1)[1] + log.at(-1)[2];
const posts = (r, end) => r.requests.filter((x) => x.method === 'POST' && x.path.endsWith(end)).length;

test('a whole flight: one hold, many signed lines, one exact split', async () => {
  const { s, f } = flightsOf(), a = ok(await f.call('start', {}));
  assert.deepEqual(Object.keys(a), ['id', 'seed', 'hold']); assert.deepEqual(a.hold, { coins: 5000, dollars: 500 });
  // The answer goes out first. The clock opens the deal after it.
  assert.equal(ok(await f.call('look', a.id)).state, null); assert.ok(s.at <= Date.now()); await f.alarm();
  const held = ok(await f.call('look', a.id)); assert.equal(held.state, 'Held'); assert.equal(held.split, null); assert.equal(cash(s, held.deal.city), GRANT - 501n * DOLLAR); assert.ok(s.at > Date.now() + 50 * MINUTE, 'nobody asks again while the crow flies');
  const log = fly(a.seed, 14, { no: (n) => n === 4 || n === 5 || n === 9, miss: (n) => n % 6 === 0, extra: [3, 2] }), r = ok(await f.call('land', { id: a.id, log })), earned = sum(log);
  assert.equal(r.state, 'Settled'); assert.ok(earned > 100); assert.deepEqual(r.split, { crow: { coins: earned, dollars: earned / 10 }, city: { coins: HOLD - earned, dollars: (HOLD - earned) / 10 } }); assert.equal(r.earned.coins, earned);
  // The money itself: the crow has what it earned, the city has the rest and the judge's fee, and nothing is lost.
  assert.equal(cash(s, r.deal.crow), GRANT + BigInt(earned) * COIN); assert.equal(cash(s, r.deal.city), GRANT - BigInt(earned) * COIN);
  assert.deepEqual(r.deal.states.map((x) => x.state), ['Offered', 'AcceptedByAdjudicator', 'Held', 'Settled']);
  assert.equal(r.lines.length, 12); assert.equal(r.refused, 3); assert.deepEqual(r.lines.map((l) => [l.offer, l.price.coins, l.delivered]), [...log.slice(0, -1).filter((x) => x[1]).map((x) => [x[0], x[2], x[3] === 1]), [0, 5, true]]);
  // Two of the eight posts are for test money, and only the first flight needs them.
  assert.equal(r.calls.posts, 8); assert.equal(posts(r, '/v1/faucet'), 2); assert.equal(r.calls.gets, 28); assert.ok(r.requests.every((x) => x.status === 200 && x.to.endsWith('.standin.test') && x.got > 0));
  const b = ok(await f.call('start', {})); await f.alarm(); const second = ok(await f.call('land', { id: b.id, log: fly(b.seed, 3) })); assert.equal(second.calls.posts, 6); assert.equal(second.calls.gets, 28);
});

test('both agents signed every line, each line names the one before it, and the split stands on the last one', async () => {
  const { s, f } = flightsOf(), a = ok(await f.call('start', {})), r = ok(await f.call('land', { id: a.id, log: fly(a.seed, 6, { extra: [1, 0] }) })); let before = r.deal.id, total = 0;
  const types = { Line: [['deal', 'bytes32'], ['what', 'string'], ['offer', 'uint32'], ['stops', 'uint8'], ['price', 'uint256'], ['delivered', 'bool'], ['total', 'uint256'], ['before', 'bytes32']].map(([name, type]) => ({ name, type })) };
  for (const l of r.lines) {
    total += l.delivered ? l.price.coins : 0; assert.equal(l.total.coins, total); assert.equal(l.before, before); before = l.hash;
    const message = { deal: r.deal.id, what: l.what, offer: l.offer, stops: l.stops, price: BigInt(l.price.coins) * COIN, delivered: l.delivered, total: BigInt(l.total.coins) * COIN, before: l.before };
    for (const who of ['city', 'crow']) assert.equal((await recoverTypedDataAddress({ domain: { name: 'Crow game flight', version: '1' }, types, primaryType: 'Line', message, signature: l.signed[who] })).toLowerCase(), r.deal[who]);
  }
  assert.equal(JSON.parse(s.db.prepare('SELECT flight FROM flights WHERE id = ?').get(a.id).flight).lines.at(-1).hash, before);
});

test('a flight that earns nothing gives everything back', async () => {
  for (const log of [[['extra', 0, 0]], [[1, 0, 0, 0, 0], [2, 0, 0, 0, 0], ['extra', 0, 0]], null]) {
    const { s, f } = flightsOf(), a = ok(await f.call('start', {})), r = ok(await f.call('land', { id: a.id, log: log ?? fly(a.seed, 5, { miss: () => true }) }));
    assert.equal(r.state, 'Settled'); assert.deepEqual([r.split.crow.coins, r.split.city.coins], [0, HOLD]); assert.equal(cash(s, r.deal.city), GRANT); assert.equal(cash(s, r.deal.crow), GRANT);
  }
});

test('more than the hold is paid up to the hold and no further', async () => {
  const { s, f } = flightsOf(); let a, log; do { a = ok(await f.call('start', {})); log = fly(a.seed, 199); } while (sum(log) <= HOLD); const earned = sum(log); // about one seed in twenty-five is too poor
  const r = ok(await f.call('land', { id: a.id, log })); assert.equal(r.earned.coins, earned); assert.deepEqual([r.split.crow.coins, r.split.city.coins], [HOLD, 0]); assert.equal(cash(s, r.deal.crow), GRANT + 500n * DOLLAR);
});

test('what cannot have happened is refused, and the flight can still land with the truth', async () => {
  const { f } = flightsOf(), a = ok(await f.call('start', {})), log = fly(a.seed, 6, { no: (n) => n === 3 }), put = (i, row) => log.map((r, k) => (k === i ? row : r)), offers = (n) => forkAt(a.seed, n), at = (n, side) => offers(n).find((o) => o.side === side);
  const land = async (x) => (await f.call('land', { id: a.id, log: x })).status;
  const forged = {
    'a price above the offer': put(1, [2, 1, at(2, 1).pay + 1, 1, 0]), 'a price below the offer': put(1, [2, 1, at(2, 1).pay - 1, 1, 0]), 'a raise without a no before it': put(1, [2, 1, priceOf(at(2, 1), 1), 1, 0]), 'the raise of two noes after one': put(3, [4, 1, priceOf(at(4, 1), 2), 1, 0]), 'no raise after a no': put(3, [4, 1, at(4, 1).pay, 1, 0]),
    'a fork left out': log.filter((_, i) => i !== 1), 'forks the wrong way round': [log[1], log[0], ...log.slice(2)], 'a fork twice': [log[0], ...log],
    'pay for a no': put(2, [3, 0, 5, 0, 0]), 'a no that was delivered': put(2, [3, 0, 0, 1, 0]), 'a third way': put(1, [2, 2, 20, 1, 0]), 'delivered twice': put(1, [2, 1, at(2, 1).pay, 2, 0]),
    'too many nuts': put(6, ['extra', 5000, 0]), 'nuts below nothing': put(6, ['extra', -1, 0]), 'a time that runs backwards': [[...log[0].slice(0, 4), 3], ...log.slice(1)], 'a flight longer than it can have been': log.map((r) => (r.length === 5 ? [...r.slice(0, 4), 4000] : r)),
  };
  for (const [what, x] of Object.entries(forged)) assert.equal(await land(x), 400, what);
  // All six ways lie at the start of the flight, so nothing on them is worth more than one.
  const top = extraMost([1, 2, 3, 4, 5, 6].map((n) => (n === 3 ? { until: 0 } : { ...offers(n).sort((p, q) => q.pay - p.pay)[0], until: 0 })));
  assert.equal(await land(put(6, ['extra', top + 1, 0])), 400, 'one more than there was'); assert.equal(await land(put(6, ['extra', top, 0])), 200, 'all there was');
});

test('garbage is refused, and nothing a player typed is kept', async () => {
  const { s, f } = flightsOf(), a = ok(await f.call('start', {})), typed = 'PLAYER TYPED <b>hi</b>', good = fly(a.seed, 2), end = ['extra', 0, 0];
  const bad = [undefined, null, 'x', 7, {}, [], [end, end], [null, end], [[], end], [{ 0: 1, length: 5 }, end], [['1', '1', '12', '1', '0'], end], [[1, 1, 12.5, 1, 0], end], [[1, 1, null, 1, 0], end], [[1, 1, 1e999, 1, 0], end], [[1, 1, 12, true, 0], end], [[...good[0], 0], end], [[typed, 1, 12, 1, 0], end], [good[0]], [good[0], ['extra', typed, 0]], [good[0], ['extra', 0, 0, typed]], [good[0], [typed, 0, 0]], [good[0], ['extra', .5, 0]], [...Array.from({ length: 200 }, (_, i) => [i + 1, 0, 0, 0, 0]), end]];
  for (const log of bad) assert.equal((await f.call('land', { id: a.id, log })).status, 400, JSON.stringify(log)?.slice(0, 80));
  for (const id of [undefined, null, 5, {}, typed, 'GAME-', "' OR 1=1 --", newGameId()]) { assert.equal((await f.call('land', { id, log: good })).status, 404); assert.equal((await f.call('look', id)).status, 404); }
  ok(await f.call('land', { id: a.id, log: good, name: typed, note: { [typed]: typed } })); ok(await f.call('start', { name: typed }));
  for (const t of ['flights', 'standin', 'agents']) assert.ok(!/TYPED|OR 1=1/.test(JSON.stringify(s.db.prepare(`SELECT * FROM ${t}`).all())), t);
  // The longest list that is allowed passes.
  const b = ok(await f.call('start', {})), long = addUp(b.seed, [...Array.from({ length: 199 }, (_, i) => [i + 1, 0, 0, 0, 0]), end]); assert.equal(long.refused, 199);
});

test('the same landing twice settles once, also at the same moment, and another one is refused', async () => {
  const { s, f } = flightsOf(), a = ok(await f.call('start', {})), log = fly(a.seed, 4), both = await Promise.all([f.call('land', { id: a.id, log }), f.alarm(), f.call('land', { id: a.id, log })]), [one, , two] = both, three = await f.call('land', { id: a.id, log });
  assert.deepEqual(ok(two), ok(one)); assert.deepEqual(ok(three), one.body); assert.equal(posts(three.body, '/settlements'), 1); assert.equal(posts(three.body, '/v1/commitments'), 1); assert.equal(cash(s, one.body.deal.crow), GRANT + BigInt(sum(log)) * COIN);
  for (const other of [fly(a.seed, 3), [['extra', 0, 0]], 'x', undefined]) assert.equal((await f.call('land', { id: a.id, log: other })).status, 409);
  assert.deepEqual(ok(await f.call('look', a.id)), one.body);
});

test('a program that stops right after the split was sent loses nothing', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 1) }); const { s, f } = flightsOf(), a = ok(await f.call('start', {})), log = fly(a.seed, 5); await f.alarm(); const keep = f.keep.bind(f); let splits = 0;
  // The split reaches the server, and then nothing is written down any more.
  f.keep = (x) => { if (splits) throw new Error('the lights went out'); keep(x); if (x.requests.some((q) => q.path === '/v1/prepare/settlement')) splits++; }; const quiet = console.error; console.error = () => {}; assert.equal((await f.call('land', { id: a.id, log })).status, 500); console.error = quiet; assert.equal(splits, 1);
  const again = new Flights(s, {}); assert.equal(ok(await again.call('look', a.id)).state, 'Held'); const r = ok(await again.call('land', { id: a.id, log })); assert.equal(r.state, 'Settled'); assert.equal(r.lines.length, 6); assert.equal(r.split.crow.coins, sum(log)); assert.equal(cash(s, r.deal.crow), GRANT + BigInt(sum(log)) * COIN);
});

test('fifty flights in a row, and ten at once', async () => {
  const { s, f } = flightsOf(); f.pace.most = 1000; let earned = 0, last;
  const one = async (k) => { const a = ok(await f.call('start', {})); if (k % 2) await f.alarm(); const log = fly(a.seed, k % 5, { no: (n) => n % 3 === 0 }), r = ok(await f.call('land', { id: a.id, log })); assert.equal(r.state, 'Settled'); assert.equal(r.split.crow.coins, sum(log)); earned += sum(log); last = r; };
  for (let k = 0; k < 50; k++) await one(k);
  await Promise.all(Array.from({ length: 10 }, (_, k) => one(k)));
  assert.equal(cash(s, last.deal.crow), GRANT + BigInt(earned) * COIN); assert.equal(cash(s, last.deal.city), GRANT - BigInt(earned) * COIN);
});

test('a crow that never lands: both sign everything back before the hour is over, and a day later it is forgotten', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 1) });
  const { s, f } = flightsOf(), a = ok(await f.call('start', {})); await f.alarm(); t.mock.timers.tick(s.at - Date.now()); assert.equal(Date.now() - Date.UTC(2027, 0, 1), LIMITS.leftAfterMin * MINUTE); await f.alarm();
  const r = ok(await f.call('look', a.id)); assert.equal(r.state, 'Settled'); assert.equal(r.split.city.coins, HOLD); assert.equal((await f.call('land', { id: a.id, log: fly(a.seed, 2) })).status, 410);
  t.mock.timers.tick(DAY); await f.alarm(); assert.equal((await f.call('look', a.id)).status, 404);
  assert.equal(s.db.prepare('SELECT COUNT(*) AS n FROM flights').get().n, 0); assert.deepEqual(s.db.prepare("SELECT k FROM standin WHERE k NOT LIKE 'cash %'").all(), []);
});

test('starts have a limit for each place, and old flights make room for new ones instead of stopping them', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 1) });
  const { s, f } = flightsOf(), codes = []; for (let i = 0; i < LIMITS.startsAMinute + 2; i++) codes.push((await f.call('start', {}, 'here')).status);
  assert.equal(codes.filter((c) => c === 200).length, LIMITS.startsAMinute); assert.equal(codes.at(-1), 429); assert.equal((await f.call('start', {}, 'there')).status, 200); t.mock.timers.tick(MINUTE); assert.equal((await f.call('start', {}, 'here')).status, 200);
  const row = s.db.prepare('INSERT INTO flights VALUES (?, ?, ?, 0, 0, ?)'); for (let i = 0; i < LIMITS.flightsKept + 5; i++) row.run(`old ${i}`, i, Date.now() + DAY, '{}');
  t.mock.timers.tick(MINUTE); ok(await f.call('start', {}, 'here')); assert.equal(s.db.prepare('SELECT COUNT(*) AS n FROM flights WHERE open = 0').get().n, LIMITS.flightsKept); assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM flights WHERE id = 'old 0'").get().n, 0);
});

/* The switch to the real test network. It is off, and here a slow stand-in plays the network. */
test('with the switch on, a flight waits for the chain step by step, sends each step once, and only a few flights a day go there', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 1) });
  // The state of a deal is seen two looks late, as on a chain where a step needs a block.
  const server = standIn(new Map()), seen = new Map(); let calls = 0;
  const net = async (url, init) => { calls++; const r = await server(url, init), b = await r.json(), id = b.commitmentId, held = seen.get(id) ?? []; if (id && b.escrowState) { if (init.method === 'GET') held.push(b.escrowState); seen.set(id, held); b.escrowState = held.at(-3) ?? 'Offered'; if (b.escrowState !== 'Settled') delete b.settled; } return new Response(JSON.stringify(b), { status: r.status }); };
  const { s, f } = flightsOf({ FLIGHTS_ON_CROW: 'on', OPERATORS: STAND_IN.join(',') }, net), ring = async () => { t.mock.timers.tick(Math.max(0, s.at - Date.now())); await f.alarm(); }, a = ok(await f.call('start', {})); let r;
  for (let i = 0; i < 12 && (r = ok(await f.call('look', a.id))).state !== 'Held'; i++) await ring();
  assert.equal(r.state, 'Held'); const quiet = calls; assert.ok(s.at - Date.now() > 50 * MINUTE); assert.equal(calls, quiet);
  const log = fly(a.seed, 3); r = ok(await f.call('land', { id: a.id, log })); assert.equal(r.state, 'Held', 'the answer does not wait for the chain'); assert.equal(r.split, null);
  for (let i = 0; i < 12 && (r = ok(await f.call('look', a.id))).state !== 'Settled'; i++) await ring();
  assert.equal(r.split.crow.coins, sum(log)); assert.deepEqual(['/v1/commitments', '/agree', '/settlements'].map((p) => posts(r, p)), [1, 1, 1]); assert.match(r.what, /test network/);
  for (let i = 1; i < LIMITS.onCrowADay + 2; i++) ok(await f.call('start', {})); assert.equal(s.db.prepare('SELECT COUNT(*) AS n FROM flights WHERE live = 1').get().n, LIMITS.onCrowADay);
});
test('when the API is down the player still lands, and after a few tries the deal is left to its deadline', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 1) }); const quiet = console.error; console.error = () => {};
  const { s, f } = flightsOf({ FLIGHTS_ON_CROW: 'on', OPERATORS: STAND_IN.join(',') }, async () => { throw new Error('nobody there'); }), a = ok(await f.call('start', {})); await f.alarm(); const r = ok(await f.call('land', { id: a.id, log: fly(a.seed, 2) })); assert.equal(r.state, null); assert.equal(r.landed, true); assert.match(r.trouble, /nobody there/);
  for (let i = 0; i < 10 && s.db.prepare('SELECT open FROM flights').get().open; i++) { t.mock.timers.tick(s.at - Date.now()); await f.alarm(); } console.error = quiet; assert.equal(s.db.prepare('SELECT open FROM flights').get().open, 0);
});

/* The door and the card. */
test('the landing card says one line about the deal, and leads to the whole record', async () => {
  class El { constructor(tag) { this.tag = tag; this.kids = []; this.at = {}; } append(...k) { this.kids.push(...k); } setAttribute(k, v) { this.at[k] = v; } get text() { return this.kids.map((k) => (k instanceof El ? k.text : String(k))).join(''); } all(t) { return this.kids.flatMap((k) => (k instanceof El ? [...(k.tag === t ? [k] : []), ...k.all(t)] : [])); } }
  const was = globalThis.document; globalThis.document = { createElement: (t) => new El(t) };
  try {
    const { receipt } = await import('../web/receipt.js'), { f } = flightsOf(), a = ok(await f.call('start', {})), wait = receipt(ok(await f.call('look', a.id))), log = fly(a.seed, 40, { miss: (n) => n === 2, extra: [2, 1] }), e = receipt(ok(await f.call('land', { id: a.id, log })));
    assert.equal(wait.text, 'Both sides are signing the deal. See the deal'); assert.equal(e.text, 'All 40 jobs were one Crow deal. See the deal'); assert.equal(e.all('a')[0].at.href, `/deal/${a.id}`); assert.equal(receipt(null).text, 'This flight could not be saved as a deal.');
  } finally { globalThis.document = was; }
});

test('the tables in docs/one-deal.md are the ones the tool prints', () => {
  const book = readFileSync(new URL('../docs/one-deal.md', import.meta.url), 'utf8'), { cost, when } = tables();
  assert.ok(book.includes(cost.join('\n'))); assert.ok(book.includes(when.join('\n')));
  // The study before it counted an offer every ten seconds without the pause between flights. Only those two numbers differ.
  assert.deepEqual(against().filter((c) => !c.same).map((c) => [c.study, c.here]), [['3 min', '5 min 20 s'], ['7 min', '12 min 40 s']]);
});
