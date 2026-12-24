// The downhill game: its rules played alone, and the page itself flown by a made-up hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bumpAt, costAt, extraMost, forkAt, LEAST, lengthOf, levelOf, MOST, pairAt, priceOf, Purse, raiseAt, secsOf, SKY, START } from '../web/glide/offers.js';
import { dice, flyOne, playRules } from '../tools/fly-offers.js';
import { HANDS } from '../tools/hands.js';
const middle = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)], reach = (size) => 1 / (1 + Math.exp(-(-2.2 + .9 * size)));
const flights = (habit, n = 1500) => Array.from({ length: n }, (_, k) => playRules(habit, reach, .05, k)), earned = (habit) => middle(flights(habit).map((p) => p.earned));

test('the first fork is a small job and a big one, and both are easy', () => { for (let k = 0; k < 50; k++) { const p = pairAt(1, dice(k)).sort((a, b) => a.stops - b.stops); assert.deepEqual(p.map((o) => o.stops), [2, 3]); assert.ok(p[1].pay > p[0].pay && p.every((o) => o.size > 7 && !o.things)); } });
test('every job has a place to pick the message up and another to drop it off, never more things in the way than stops, and always pays something', () => { for (let k = 0; k < 400; k++) for (const n of [1, 3, 7, 15, 40]) for (const o of pairAt(n, dice(k * 41 + n))) assert.ok(o.stops >= LEAST && o.stops <= MOST && o.things < o.stops && o.things >= 0 && o.pay >= 3 && o.size >= 2.6, JSON.stringify(o)); });
test('no offer is better in every way: the long one pays more, and and the short one is never far behind for its time', () => { for (let k = 0; k < 3000; k++) { const n = 1 + (k % 30), [a, b] = pairAt(n, dice(k)).sort((x, y) => x.stops - y.stops), per = (o) => o.pay / secsOf(o.stops, n); assert.ok(b.stops > a.stops && b.pay > a.pay * 1.2 && per(b) < per(a) * (1.55 + .16 * b.things) && per(b) > per(a) * .86, `${n}: ${JSON.stringify([a, b])}`); } });
test('the price on a sign stays as it is, and a no lifts the next ones', () => { const o = { pay: 100 }; assert.deepEqual([0, 1, 2, 9].map((k) => priceOf(o, k)), [100, 135, 170, 170]); assert.deepEqual([0, 1, 2, 9].map(raiseAt), [0, 35, 70, 70]); const p = new Purse(); p.fly(20); assert.equal(p.take(o), 100); p.take(null); assert.equal(p.take(o), 135); assert.equal(p.take(o), 100); });
test('flying costs one more after every sky, whatever the crow does, and a hit costs five seconds of it', () => { assert.deepEqual([0, 1, SKY - 1, SKY, 2 * SKY, 9.5 * SKY].map(costAt), [1, 1, 1, 2, 3, 10]); const p = new Purse(); p.fly(3); assert.equal(p.money, START - 3); p.t = SKY; p.fly(3); assert.equal(p.money, START - 3 - 6); p.bump(); assert.equal(p.money, START - 9 - bumpAt(SKY)); p.fly(1e6); assert.equal(p.money, 0); p.bump(); assert.equal(p.money, 0); });
test('every flight ends, also the best one', () => { for (const p of flights('looks at the next two')) assert.ok(p.n < 110 && p.t < 700, `${p.n} forks`); });
test('small things never pay for the way they lie on, at any speed the crow can reach', () => {
  // 50 metres a second is the fastest it ever gets. After a no there is no stop, and only the parting and one stretch to fly.
  for (let t = SKY; t < 60 * SKY; t += SKY) for (let stops = 0; stops <= MOST; stops++) { const things = Math.min(3, Math.max(0, stops - 1)); assert.ok(extraMost([{ until: t, stops, things }]) < (costAt(t) * lengthOf(stops)) / 50, `after ${t} seconds, ${stops} stops`); }
});
// A sure hand reaches 99 of 100 stops at first and 96 at the end; `reach` is a hand between that and an ordinary one.
const sure = (size) => 1 / (1 + Math.exp(-(.9 + .7 * size))), by = (habit, hand, n = 1500) => middle(Array.from({ length: n }, (_, k) => playRules(habit, hand, .05, k).earned));
test('thinking pays: whoever looks ahead earns more than every simple habit', () => {
  for (const [hand, more] of [[sure, 1.12], [reach, 1.03]]) { const best = by('looks at the next two', hand); for (const h of ['always the short one', 'always the long one', 'always the higher price', 'always the left one', 'most per second']) assert.ok(best > by(h, hand) * more, `${h}: ${by(h, hand)} against ${best}`); }
});
test('the bigger number is no recipe, and neither is a no', () => {
  assert.ok(by('always the higher price', sure) < by('looks at the next two', sure) * .8); assert.ok(by('no if the next is better', sure) < by('looks at the next two', sure) * 1.06); assert.ok(by('no if the next is better', reach) < by('most per second I can deliver', reach) * .97);
});
test('a no is worth it now and then, but nobody can live on it', () => { const p = flights('looks at the next two'), share = p.reduce((a, q) => a + q.refused, 0) / p.reduce((a, q) => a + q.n, 0); assert.ok(share > .08 && share < .35, `${share}`); assert.ok(middle(flights('never takes anything').map((q) => q.earned)) < earned('always the short one') / 4); });
test('neither the short offers nor the long ones are always right', () => { let short = 0, all = 0; for (let k = 0; k < 2000; k++) { const n = 2 + (k % 14), [a, b] = pairAt(n, dice(k)).sort((x, y) => x.stops - y.stops); if (a.stops === b.stops) continue; all++; const per = (o) => (o.pay * reach(o.size) ** o.stops) / (2 + o.stops); short += per(a) > per(b); } assert.ok(short / all > .3 && short / all < .7, `${short / all}`); });
test('on the page, a steady hand earns a lot and the books are right', async () => { for (const k of [1, 2]) { const r = await flyOne(HANDS.steady, 'most per second', k); assert.ok(r.over && r.earned > 150 && r.paid >= 5, JSON.stringify(r)); assert.equal(r.log.filter((e) => ['paid', 'nuts', 'tricks'].includes(e.kind)).reduce((a, e) => a + e.pay, 0), r.earned); const deals = r.log.filter((e) => e.kind === 'agreed').length, ends = r.log.filter((e) => e.kind === 'paid' || e.kind === 'missed').length; assert.equal(deals, ends, 'every deal ends once'); assert.equal(r.log.at(-1).kind, 'landed'); } });
test('the score is the time in the air: what was earned and the 40 of the start is what flying cost, and the hits', async () => {
  const cost = (t) => { let c = 0; for (let k = 0; k * SKY < t; k++) c += (k + 1) * Math.min(SKY, t - k * SKY); return c; };
  const all = [...await Promise.all([1, 2, 3].map((k) => flyOne(HANDS.average, 'most per second', k))), await flyOne(null, 'never takes anything', 3)];
  // The sign that is lit just before a choice is the one the choice becomes.
  const chosen = all.reduce((a, r) => a + r.chosen, 0), lied = all.reduce((a, r) => a + r.lied, 0); assert.ok(chosen > 20 && lied <= chosen * .05, `${lied} of ${chosen}`);
  for (const r of all) { const over = r.earned + START - cost(r.secs); assert.ok(over > -1 && over < 1 + r.hits * bumpAt(r.secs), `${over} with ${r.hits} hits`); } assert.ok(all.some((r) => !r.hits));
});
test('on the page, whoever does nothing says no and lands soon', async () => { const r = await flyOne(null, 'never takes anything', 3); assert.ok(r.over && r.earned < 12 && r.paid === 0 && r.secs < 60, JSON.stringify({ ...r, log: 0 })); });
test('whoever knows the seed can add up the whole flight again', async () => {
  const r = await flyOne(HANDS.steady, 'most per second', 4), taken = r.log.filter((e) => e.kind === 'agreed'), rows = [], jobs = [0]; let noes = 0;
  for (const e of r.log) { if (e.kind === 'no' || e.kind === 'agreed') jobs.push(jobs.at(-1) + (e.kind === 'agreed' ? 1 : 0)); if (e.kind === 'no') { noes++; rows.push({ until: r.secs }); } else if (e.kind === 'agreed') { const o = forkAt('f4', e.n, levelOf(e.n, jobs[Math.max(0, e.n - 3)])).find((q) => q.side === e.side); assert.equal(o.stops, e.stops); assert.equal(e.pay, priceOf(o, noes)); rows.push({ ...o, until: r.secs }); noes = 0; } }
  const extra = r.log.filter((e) => e.kind === 'nuts' || e.kind === 'tricks').reduce((a, e) => a + e.pay, 0); assert.ok(taken.length > 5 && extra > 0 && extra <= extraMost(rows), `${extra} of ${extraMost(rows)}`);
});
