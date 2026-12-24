// Is the downhill game a game? Plays it many times with different habits and different hands, and prints what each one earns.
// First it flies the page's own code with a made-up hand, to see how often a stop is reached. Then it plays the rules alone, many thousand times.
// Run: node tools/fly-offers.js [flights per number]
import { cpus } from 'node:os';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { HANDS } from './hands.js';
import { levelOf, nutsOn, pairAt, priceOf, Purse, secsOf, sizeAt, speedAt } from '../web/glide/offers.js';

export const dice = (k) => { let s = (k + 1) * 7919; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/* ---------- Habits: which way to fly. `P(o)` is my chance to deliver it, `now(o)` what it pays, `secs(o)` how long it takes. ---------- */
export const HABITS = {
  'always the short one': ({ a }) => a.reduce((x, y) => (y.stops < x.stops ? y : x)),
  'always the long one': ({ a }) => a.reduce((x, y) => (y.stops > x.stops ? y : x)),
  'always the higher price': ({ a, now }) => a.reduce((x, y) => (now(y) > now(x) ? y : x)),
  'always the left one': ({ a }) => a[0],
  'most per second': ({ a, now, secs }) => a.reduce((x, y) => (now(y) / secs(y) > now(x) / secs(x) ? y : x)),
  'most per second I can deliver': ({ a, now, secs, P }) => a.reduce((x, y) => ((P(y) * now(y)) / secs(y) > (P(x) * now(x)) / secs(x) ? y : x)),
  // Money is the score and the fuel at once, so an offer is worth the seconds it buys less the seconds it takes.
  'most time left': ({ a, now, secs, P, c }) => a.reduce((x, y) => ((P(y) * now(y)) / c - secs(y) > (P(x) * now(x)) / c - secs(x) ? y : x)),
  'most per second I can deliver, and no to bad ones': ({ a, now, secs, P, money, n, c, bar = 1.05 }) => { const x = a.reduce((p, q) => ((P(q) * now(q)) / secs(q) > (P(p) * now(p)) / secs(p) ? q : p)); return money > (secsOf(0, n) + 14) * c && (P(x) * now(x)) / secs(x) < bar * c ? null : x; },
  'looks at the next two': ({ a, b, now, secs, P, money, n, c }) => {
    // What this way brings, together with the best of the next fork after it. The next offers gain when I say no.
    const worth = (o, raise) => P(o) * o.pay * raise; let best = null, top = -1e9; for (const o of [...a, null]) { const t = o ? secs(o) : secsOf(0, n); if (o && money < t * .55 * c) continue; const nextUp = Math.max(...b.map((q) => worth(q, o ? 1 : 1.35) - secs(q) * c * .9)), v = (o ? P(o) * now(o) : 0) - t * c + nextUp; if (!o && money < (t + 12) * c) continue; if (v > top) { top = v; best = o; } } return best;
  },
  // The simplest way to use a no: refuse while the best one after this fork, with the raise, pays that much more for its time.
  'no if the next is better': (x) => refuse(x, 1), 'no if the next is much better': (x) => refuse(x, 1.4),
  'never takes anything': () => null,
};

function refuse({ a, b, now, secs, P, money, n, c, noes = 0 }, times) {
  const per = (o, pay, more = 0) => (P(o) * pay) / (secs(o) + more), one = a.reduce((x, y) => (per(y, now(y)) > per(x, now(x)) ? y : x)), later = Math.max(...b.map((o) => per(o, priceOf(o, noes + 1), 4)));
  return money > (secsOf(0, n) + 12) * c && later > times * per(one, now(one)) ? null : one;
}

/* ---------- The real flight, flown by a made-up hand ---------- */
export async function flyOne(hand, habit, k, most = 420) {
  const { ride } = await import('../web/glide/ride.js'), { W } = await import('../web/words.js'), log = [], R = ride({ seed: `f${k}`, words: W.ride, on: (e) => log.push(e) }), rnd = dice(k + 500), { stage, steer, trail } = R, seen = [], lit = []; let lied = 0, chosen = 0, nx = 0, ny = 0, sx = 0, sy = 0, forkNow = null, way = 0; const [late, shake] = hand ?? [0, 0], back = Math.round(late * 60);
  for (const p of Object.values(stage.p)) { p.use = () => {}; p.set = () => {}; } for (const l of [stage.dots, stage.lines, stage.ribbon]) { l.put = () => {}; l.draw = () => {}; } for (const p of stage.parts) { p.copies.fill = () => {}; } stage.parts = []; stage.full = () => {}; steer.kind = 'mouse'; R.fit(); R.asked(); const sizes = {};
  for (let i = 0; i < most * 60 && !R.over; i++) {
    const b = R.bird, f = R.fork, h = R.hold; if (f && f !== forkNow && f.leg.z - b.z < 90) { forkNow = f; const P = () => 1, pick = HABITS[habit]({ a: f.pair, b: R.deals[0]?.pair ?? f.pair, now: (o) => priceOf(o, R.purse.noes), secs: (o) => secsOf(o.stops, R.purse.n + 1), P, money: R.purse.money, n: R.purse.n + 1, c: R.purse.cost, noes: R.purse.noes }); way = pick ? pick.side : 0; }
    let to = null; if (h) { const r = h.o.rings[h.i], thing = R.things.find((q) => q.z > b.z + 4 && q.z < r.z && q.z - b.z < 60 && q.x !== undefined); to = [r.x, r.y, r.z]; if (thing) { const X = b.x + ((r.x - b.x) * (thing.z - b.z)) / (r.z - b.z), Y = b.y + ((r.y - b.y) * (thing.z - b.z)) / (r.z - b.z); if (Math.hypot(X - thing.x, Y - thing.y) < thing.r + 1.6) to = [thing.x + (X >= thing.x ? 1 : -1) * (thing.r + 3), Y, thing.z]; } } else if (f && f.way === null && f.leg.z - b.z < 30) { const z = Math.max(b.z + 45, f.leg.z + 90); to = [trail.middle(z, way, f.leg), trail.fall(z) + 10, z]; } else { const z = b.z + 50; to = [b.x, trail.fall(z) + 11, z]; }
    if (hand && stage.view) { const p = stage.spot(to); seen.push([p.x * 2 - 1, 1 - p.y * 2]); nx += -nx * .03 + (rnd() - .5) * shake * .45; ny += -ny * .03 + (rnd() - .5) * shake * .45; const g = seen[Math.max(0, seen.length - 1 - back)]; sx += (g[0] - sx) * .16; sy += (g[1] - sy) * .16; steer.x = Math.max(-1, Math.min(1, sx + nx)); steer.y = Math.max(-1, Math.min(1, sy + ny)); }
    if (h && h !== forkNow?.seen) { if (forkNow) forkNow.seen = h; const s = (Math.round(h.o.size * 2) / 2).toFixed(1); h.key = s; (sizes[s] ??= [0, 0, 0, 0])[2] += h.o.things; }
    // Was the sign that was lit a third of a second before the choice the one it became?
    if (f && f.way === null) lit.push(f.lead ?? 0);     const was = h ? h.i : 0, missed = R.purse.missed, hits = R.purse.hits; R.step(1 / 60, R.t * 1000); if (f && f.way !== null && lit.length) { chosen++; if (lit[Math.max(0, lit.length - 20)] !== f.way) lied++; lit.length = 0; } if (h?.key) { const c = sizes[h.key]; if (R.purse.missed > missed) c[1]++; else if (h.i > was) { c[0]++; c[1]++; } c[3] += R.purse.hits - hits; }
  }
  const p = R.purse; R.close(); return { earned: p.earned, secs: p.t, paid: p.paid, missed: p.missed, refused: p.refused, hits: p.hits, nuts: p.nuts, tricks: p.tricks, sizes, over: R.over, log, lied, chosen };
}

/* ---------- The rules alone ---------- */
// The chance to reach a stop of this size, a straight line on the scale of odds, drawn through what the hand did above.
export function playRules(habit, stopChance, hitChance, k, opt = {}, nut = .45) {
  const rnd = dice(k), pick = (m) => { for (let i = 0; i < m; i++) if (rnd() < nut) p.extra('nuts'); }, p = new Purse(); let deals = [pairAt(1, rnd), pairAt(2, rnd)]; p.fly(6);
  while (p.money > 0 && p.n < 400) {
    const n = p.n + 1, a = deals[0], P = (o) => stopChance(o.size) ** o.stops, o = HABITS[habit]({ a, b: deals[1], n, c: p.cost, noes: p.noes, money: p.money, P, now: (q) => priceOf(q, p.noes), secs: (q) => secsOf(q.stops, n), ...opt }); if (o) opt.see?.(n, p.cost, (P(o) * priceOf(o, p.noes)) / secsOf(o.stops, n)); const pay = p.take(o); deals.shift(); deals.push(pairAt(n + 2, rnd, levelOf(n + 2, p.n - p.refused - (o ? 1 : 0))));
    const secs = secsOf(o ? o.stops : 0, n) * (o ? 1 : speedAt(n) / (speedAt(n) + 8)); if (!o) { if (!p.fly(secs)) break; pick(nutsOn(0)); continue; }
    const each = secs / (o.stops + 1.5); let ok = true; if (!p.fly(each * 1.6)) break; for (let i = 0; i < o.stops && ok; i++) { if (i && i <= o.things && rnd() < hitChance) p.bump(); if (i && !p.fly(each)) { ok = false; break; } if (p.money <= 0) { ok = false; break; } if (rnd() > stopChance(o.size)) { ok = false; p.miss(); p.fly((o.stops - 1 - i) * each * .78); } } if (p.money <= 0) break; pick(nutsOn(o.stops)); if (ok) p.pay(pay); if (p.money > 0) p.fly(each * .9);
  }
  return p;
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, at = (a, q) => [...a].sort((x, y) => x - y)[Math.floor(q * (a.length - 1))];
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.send) process.on('message', async ({ hand, habit, k }) => { const { log, ...r } = await flyOne(hand, habit, k); process.send(r); });
  else {
    const N = Number(process.argv[2] ?? 12), jobs = [], out = {}; for (const who of Object.keys(HANDS)) for (const habit of ['always the higher price', 'most per second']) for (let k = 0; k < N; k++) jobs.push({ who, habit, k, hand: HANDS[who] });
    await Promise.all(Array.from({ length: Math.max(1, Math.min(6, cpus().length - 2)) }, () => new Promise((done) => { const w = fork(fileURLToPath(import.meta.url), [], { execArgv: process.execArgv }); let job; const next = () => { job = jobs.shift(); if (!job) { w.kill(); return done(); } w.send(job); }; w.on('message', (r) => { ((out[job.who] ??= {})[job.habit] ??= []).push(r); next(); }); next(); })));
    const line = {}, hit = {}; console.log('Flown with the real code:\n| hand | habit | earned | seconds | paid | missed | hits | nuts | close or tricks |\n|---|---|---|---|---|---|---|---|---|');
    for (const who in out) { const S = {}; let things = 0, hits = 0; for (const habit in out[who]) { const r = out[who][habit]; console.log(`| ${who} | ${habit} | ${mean(r.map((x) => x.earned)).toFixed(0)} | ${mean(r.map((x) => x.secs)).toFixed(0)} | ${mean(r.map((x) => x.paid)).toFixed(1)} | ${mean(r.map((x) => x.missed)).toFixed(1)} | ${mean(r.map((x) => x.hits)).toFixed(1)} | ${mean(r.map((x) => x.nuts)).toFixed(1)} | ${mean(r.map((x) => x.tricks)).toFixed(1)} |`); for (const x of r) for (const s in x.sizes) { const c = (S[s] ??= [0, 0]); c[0] += x.sizes[s][0]; c[1] += x.sizes[s][1]; things += x.sizes[s][2]; hits += x.sizes[s][3]; } }
      console.log(`  ${who}: stops reached by size: ${Object.keys(S).sort().map((s) => `${s} m ${S[s][0]}/${S[s][1]}`).join(', ')}; things hit ${hits}/${things}`); hit[who] = things ? hits / things : 0;
      // A straight line through the odds, each size weighted by how often it was tried.
      let a = 0, b = 0; const pts = Object.entries(S).map(([s, [g, t]]) => [Number(s), Math.log((g + .5) / (t - g + .5)), t]), sw = pts.reduce((x, p) => x + p[2], 0), mx = pts.reduce((x, p) => x + p[0] * p[2], 0) / sw, my = pts.reduce((x, p) => x + p[1] * p[2], 0) / sw, sxx = pts.reduce((x, p) => x + p[2] * (p[0] - mx) ** 2, 0); b = sxx ? pts.reduce((x, p) => x + p[2] * (p[0] - mx) * (p[1] - my), 0) / sxx : 0; a = my - b * mx; line[who] = (size) => 1 / (1 + Math.exp(-(a + b * size))); console.log(`  ${who}: chance for one stop at ${[5.4, 4.5, 3.6].map((s) => `${s} m ${(100 * line[who](s)).toFixed(0)}%`).join(', ')}`); }
    console.log(`\nThe rules alone, 4000 flights each. Earned: middle one, and one in ten earns more than the last number.\n| habit | ${Object.keys(line).join(' | ')} | says no |\n|---|${Object.keys(line).map(() => '---|').join('')}---|`);
    for (const habit in HABITS) { const cells = [], no = []; for (const who in line) { const r = Array.from({ length: 4000 }, (_, k) => playRules(habit, line[who], hit[who], k)); cells.push(`${at(r.map((p) => p.earned), .5)} (${at(r.map((p) => p.earned), .9)}), ${mean(r.map((p) => p.t)).toFixed(0)} s`); no.push(mean(r.map((p) => p.refused / Math.max(1, p.n)))); } console.log(`| ${habit} | ${cells.join(' | ')} | ${no.map((x) => `${(100 * x).toFixed(0)}%`).join(' ')} |`); }
    // What a second brings and what it costs, fork by fork, for whoever takes the offer that pays best for its time. When the second number passes the first, the money runs down.
    const names = Object.keys(line); console.log(`\nWhat a second in the air brings, and what it costs, on average. In brackets: how many of a hundred flights are still up.\n| forks | ${names.join(' | ')} |\n|---|${names.map(() => '---|').join('')}`);
    const rows = names.map((who) => { const sum = Array.from({ length: 10 }, () => [0, 0, 0]); for (let k = 0; k < 2000; k++) playRules('most per second I can deliver', line[who], hit[who], k, { see: (n, c, gain) => { const r = sum[Math.floor((n - 1) / 3)]; if (r) { r[0]++; r[1] += gain; r[2] += c; } } }); return sum.map(([m, g, c]) => (m < 60 ? 'none' : `${(g / m).toFixed(1)} for ${(c / m).toFixed(1)} (${Math.round(m / 60)})`)); });
    for (let c = 0; c < 10; c++) console.log(`| ${c * 3 + 1} to ${c * 3 + 3} | ${rows.map((r) => r[c]).join(' | ')} |`);
  }
}
