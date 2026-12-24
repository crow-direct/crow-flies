// The page of the deal behind a flight: what it shows for a record. The records come from the real module, against the stand-in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { Flights } from '../server/nonstop.js';
import { forkAt, levelOf, priceOf } from '../web/glide/offers.js';
import { shown } from '../web/deal.js';

globalThis.fetch = async (url) => { throw new Error(`a real call to ${url}`); };
function flights() {
  const db = new DatabaseSync(':memory:'), sql = { exec(q, ...a) { if (!a.length && /;\s*\S/.test(q)) { db.exec(q); return { toArray: () => [] }; } const p = db.prepare(q), rows = /^\s*SELECT/i.test(q) ? p.all(...a).map((r) => ({ ...r })) : (p.run(...a), []); return { toArray: () => rows }; } };
  return new Flights({ sql, setAlarm: async () => {} }, {});
}
// A flight that takes the dearer offer at every fork, says no at the forks in `no` and misses the ones in `miss`.
function logOf(seed, forks, { no = [], miss = [], extra = [0, 0] } = {}) {
  let noes = 0; const log = [], jobs = [0];
  for (let n = 1; n <= forks; n++) { jobs.push(jobs[n - 1] + (no.includes(n) ? 0 : 1)); if (no.includes(n)) { noes++; log.push([n, 0, 0, 0, 0]); continue; } const o = forkAt(seed, n, levelOf(n, jobs[Math.max(0, n - 3)])).sort((a, b) => b.pay - a.pay)[0]; log.push([n, o.side, priceOf(o, noes), miss.includes(n) ? 0 : 1, 0]); noes = 0; }
  return [...log, ['extra', ...extra]];
}
async function record(forks, how) { const f = flights(), { body: a } = await f.call('start', {}), r = await f.call('land', { id: a.id, log: logOf(a.seed, forks, how) }); assert.equal(r.status, 200, r.body.error); return r.body; }
const num = (text) => Number(text.replaceAll(',', '')), words = (s) => JSON.stringify(s);

test('the numbers are the record\u2019s, and they add up', async () => {
  const r = await record(9, { no: [4], miss: [3, 6], extra: [3, 2] }), s = shown(r), sum = s.rows.reduce((t, x) => t + (x.ok ? num(x.price) : 0), 0);
  assert.equal(s.kind, 'done'); assert.equal(sum, r.split.crow.coins); assert.equal(num(s.rows.at(-1).total), sum); assert.deepEqual(s.share, [sum, 5000 - sum]);
  assert.deepEqual(s.head, [`${sum.toLocaleString('en-US')} to you.`, `${(5000 - sum).toLocaleString('en-US')} back.`]);
  assert.deepEqual(s.steps.map((x) => [x.when, num(x.number)]), [['Take-off', 5000], ['Every job', 9], ['Landing', sum]]); assert.equal(s.steps[1].number, String(s.rows.length));
  let total = 0; for (const x of s.rows) { total += x.ok ? num(x.price) : 0; assert.equal(num(x.total), total); }
});

test('a missed job keeps its price and adds nothing, and jobs are counted without the noes', async () => {
  const { rows } = shown(await record(6, { no: [2], miss: [4] })), missed = rows.filter((x) => !x.ok);
  assert.deepEqual(rows.map((x) => x.name), ['1', '2', '3', '4', '5', 'Nuts and tricks']); assert.equal(missed.length, 1); assert.equal(missed[0], rows[2]);
  assert.equal(missed[0].word, 'missed'); assert.ok(num(missed[0].price) > 0); assert.equal(missed[0].total, rows[1].total); assert.equal(rows[0].word, 'delivered');
});

test('an empty flight, and one that missed everything, give the whole hold back', async () => {
  const none = shown(await record(0)); assert.deepEqual(none.head, ['0 to you.', '5,000 back.']); assert.deepEqual(none.rows.map((x) => [x.name, x.stops, x.price, x.total]), [['Nuts and tricks', null, '0', '0']]);
  assert.equal(none.steps[1].number, '1'); assert.match(none.steps[1].text, /^signed line, .*no job on the list/); assert.match(none.steps[2].text, /whole hold went back/);
  const bad = shown(await record(3, { miss: [1, 2, 3] })); assert.deepEqual(bad.share, [0, 5000]); assert.ok(bad.rows.slice(0, 3).every((x) => !x.ok && x.total === '0')); assert.match(bad.steps[1].text, /one for each job/);
});

test('more than the hold: the page says what was earned, what was paid, and why', async () => {
  let r; do r = await record(199); while (r.earned.coins <= 5000); const s = shown(r), earned = r.earned.coins.toLocaleString('en-US');
  assert.deepEqual(s.head, ['5,000 to you.', '0 back.']); assert.equal(s.steps[2].number, '5,000'); assert.ok(s.steps[2].text.includes(`You earned ${earned}`)); assert.equal(s.rows.at(-1).total, earned); assert.equal(s.rows.length, 200);
});

test('a flight without a split says so, and shows no sum that was not paid', async () => {
  const r = await record(3), open = { ...r, split: null }, kind = (x) => shown({ ...open, ...x }).kind;
  assert.equal(kind({ state: 'Held', landed: false, lines: [] }), 'air'); assert.equal(kind({ state: 'Held' }), 'wait'); assert.equal(kind({ state: 'Held', trouble: 'x' }), 'stuck'); assert.equal(kind({ state: 'Refunded' }), 'off'); assert.equal(kind({ state: 'Expired', lines: [] }), 'off');
  const s = shown({ ...open, state: 'Held' }); assert.deepEqual(s.steps, []); assert.equal(s.share, null); assert.ok(s.text);
  // Right after take-off there is no deal yet, no request and no line.
  const f = flights(), { body: a } = await f.call('start', {}), fresh = shown((await f.call('look', a.id)).body); assert.equal(fresh.kind, 'air'); assert.equal(fresh.where, null); assert.deepEqual(fresh.rows, []); assert.deepEqual(fresh.dev.map(([k]) => k), ['Requests']);
});

test('it says where the flight ran', async () => {
  const r = await record(2); assert.match(shown(r).where, /made inside the game, by the rules of Crow/);
  assert.match(shown({ ...r, live: true }).where, /on a test network/);
});

test('for developers: the ID, the last hash and the requests', async () => {
  const r = await record(2), s = shown(r); assert.deepEqual(s.dev.map(([, v]) => v), [r.deal.id, r.lines.at(-1).hash, `${r.requests.length}: ${r.calls.posts} posts and ${r.calls.gets} gets`]);
});

