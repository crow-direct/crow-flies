// Downhill without an end. The way parts again and again; an offer hangs over the left way and one over the right, and straight on means no.
// Flying costs money every second. An offer pays when every stop on its way is reached. `go()` resolves when the money is gone.
import { clamp, dice, light, mix, mul, smooth } from './gl.js';
import { ORANGE, Stage } from './stage.js';
import { SKIES } from './world.js';
import { FIELD, PARK, STREET, Trail, WIDE } from './trail.js';
import { bumpAt, forkAt, lengthOf, levelOf, nutsOn, PART, priceOf, Purse, raiseAt, secsOf, speedAt, START, STEP } from './offers.js';
import { ease, RED, WHITE, Wings } from './wings.js';
import { sign, stopKind } from './post.js';
import { Score } from './score.js';
import { music, setSound, sounds, speaker } from '../sound.js';
import { h } from '../lib.js';

// One long day goes by. With every new sky, flying costs more.
const DAY = ['gold', 'dusk', 'mist', 'noon', 'rain', 'snow'], KINDS = [STREET, FIELD, PARK], CHOOSE = 72, SINGS = [['house', 'house', 26], ['roundLeaf', 'tree', 20], ['tallLeaf', 'tree', 20], ['thinLeaf', 'tree', 20], ['lamp', 'lamp', 1.6], ['person', 'person', 1.6], ['stallA', 'stall', 1.6], ['stallB', 'stall', 1.6], ['bridge', 'bridge', 1.6]], CARD = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
const blend = (a, b, t) => (Array.isArray(b) && typeof b[0] === 'number' ? b.map((v, i) => mix(a[i], v, t)) : mix(a ?? 0, b ?? 0, t));
export function skyBetween(a, b, t) {
  if (t <= 0) return a; if (t >= 1) return b; const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k !== 'motes' && k !== 'leaves') o[k] = blend(a[k], b[k], t); const l = Math.hypot(...o.sun); o.sun = o.sun.map((v) => v / l);
  const m = t < .5 ? a.motes : b.motes; o.motes = { ...m, n: m.n * Math.abs(1 - 2 * t) }; o.leaves = t < .5 ? a.leaves : b.leaves; return o;
}
// What a job is, in signs: pick up the message, fly through the rings, drop it into the yellow box. Then what gets in the way.
const dots = (o) => h('span', { class: 'dots' }, Array.from({ length: o.stops }, (_, i) => sign(stopKind(i, o.stops))), Array.from({ length: o.things }, () => sign('thing')));

export function ride({ seed, words, best = 0, on = () => {} }) {
  const few = Math.min(innerWidth, innerHeight) < 600 || (navigator.hardwareConcurrency ?? 8) < 4, rnd = dice(seed), purse = new Purse(), air = new Score({ seed }); let sky = SKIES.gold;
  const trail = new Trail({ seed: `${seed}-land`, few, sky: () => skyTo }), canvas = h('canvas', { 'aria-hidden': 'true' }), stage = new Stage(canvas, { sky: 'gold', few, trail }); stage.most = 420;
  const part = Object.fromEntries(stage.parts.map((p) => [p.name, p.copies]));

  /* ---------- What is on the screen ---------- */
  const rate = h('small', {}, words.rate(1)), cash = h('b', {}, String(START)), money = h('p', { class: 'cash' }, cash, h('span', {}, words.money, rate)), total = h('p', { class: 'sum' }, `${words.earned} `, h('b', {}, '0')), job = h('p', { class: 'job2', hidden: true }), slots = [h('div', { class: 'slot' }), h('div', { class: 'slot' })], next = h('div', { class: 'soon' }, h('small', {}, words.next), slots), mark = h('b', { class: 'next' }), aim = h('i', { class: 'aim' }), line = h('p', { class: 'say', 'aria-live': 'polite' }), big = h('b', { class: 'paid' }), signs = h('div', { class: 'signs' }), stopped = h('div', { class: 'stopped', hidden: true });
  // Music is on here from the start, unless somebody has turned the sound off.
  const loud = h('button', { type: 'button', class: 'pause loud', onclick: () => { setSound(!music()); if (music() && !w.paused) air.wake(); else air.hush(true); face(); root.focus({ preventScroll: true }); } }), face = () => { loud.replaceChildren(speaker(music())); loud.setAttribute?.('aria-label', words.sound(music())); }; face();
  const root = h('section', { class: 'glide ride', tabindex: '-1', 'aria-label': words.title }, canvas, h('div', { class: 'hud' }, h('div', { class: 'purse' }, money, total), job, h('div', { class: 'side' }, next, loud, h('button', { type: 'button', class: 'pause', 'aria-label': words.pause, onclick: () => rest(true) }, 'II'))), signs, mark, aim, line, big, stopped);
  let tell = 0; const say = (text, ms = 2200, kind = '', more = '') => { line.replaceChildren(...[text].flat(), more && h('small', {}, more)); line.className = `say on ${kind}`; tell = performance.now() + ms; };
  let told = ''; const greet = () => { told = w.hand; say(words[told], 1e9, 'big', words.rule); };
  const flash = (text, kind = '') => { big.textContent = text; big.className = 'paid'; void big.offsetWidth; big.className = `paid pop ${kind}`; };

  /* ---------- The way ---------- */
  trail.add({ z: -60, kind: PARK, parts: false, see: 4 });
  const w = new Wings({ root, stage, land: trail, z: -34, up: 21, v: 30, few }), { b, steer } = w; w.t = -1.6; const mates = [];
  let deals = [], fork = null, n = 0, rings = [], lights = [], things = [], nuts = [], posts = [], loose = [], inFog = 0, wisps = [], wisp = 0, tips = 0, guest = null, alone = 0, hold = null, fast = 0, run = 0, last = 0, live = true, done = false, ending = 0, ready = 1, grip = 0, skyFrom = SKIES.gold, skyTo = SKIES.gold, skyT = 1, shake = 0, shown = '', kind1 = '', beep = 0, level = 1, quiet = 0, left = 0, out = false, taught = new Set();
  const kindAt = (i) => KINDS[(i - 1) % KINDS.length], once = (k, ...a) => { if (!taught.has(k)) { taught.add(k); say(...a); } };
  // The next two offers can always be seen: those over the fork ahead, and those of the one after it.
  const card = (o, i) => { o.secs = words.secs(Math.round(secsOf(o.stops, i))); o.el = h('div', { class: 'offer' }, h('p', {}, o.price = h('b', {}, ''), h('small', {}, o.secs)), dots(o)); };
  function look() { while (deals.length < 2) { const i = n + deals.length + 1, pair = forkAt(seed, i, levelOf(i, purse.n - purse.refused)); pair.forEach((o) => { card(o, i); o.stopsAt = route(i, o); }); deals.push({ i, pair }); } }
  // Nuts hang a little off the straight line: whoever wants one has to swing over to it. On the way that means no they hang in a row.
  const row = (z0, step, count, u, wave) => { const s = rnd() * 6.28; return Array.from({ length: count }, (_, j) => ({ z: z0 + j * step, x: Math.sin(s + j * wave) * 5.5, u: u + Math.cos(s + j * wave) * 2 })); };
  // Where the stops of an offer lie, from the start of the parting on, and what is in the way between them.
  function route(i, o) { const kind = kindAt(i), side = kind === STREET ? 5.6 : 6.6, first = rnd() < .5 ? 1 : -1, stops = Array.from({ length: o.stops }, (_, j) => ({ z: PART + STEP * j + 12 + rnd() * 10, x: (j % 2 ? -first : first) * side * (.35 + .65 * rnd()), u: 5.2 + rnd() * 6.4 })), gaps = Array.from({ length: Math.max(0, o.stops - 1) }, (_, j) => j).sort(() => rnd() - .5).slice(0, o.things); return { stops, things: gaps.map((j) => ({ z: PART + STEP * j + 54, x: 0, u: kind === STREET ? 7.4 : 9, swing: 5.4, luck: rnd() * 6.28, kind: kind === STREET ? 'load' : 'balloon' })), nuts: Array.from({ length: nutsOn(o.stops) }, (_, j) => { const a = stops[j * 2], b = stops[j * 2 + 1] ?? { x: -a.x, z: a.z + 44, u: 8 }, t = j ? .5 : -.45, k = rnd() < .5 ? -1 : 1; return { z: mix(a.z, b.z, t), x: clamp(mix(a.x, b.x, Math.max(0, t)) + k * 4.2, -8, 8), u: clamp(mix(a.u, b.u, Math.max(0, t)) + (rnd() - .4) * 5, 4.4, 14) }; }) }; }
  function open(z, x) {
    const d = deals.shift(); n = d.i; const leg = trail.add({ z, kind: kindAt(n), x, canal: n % 6 === 4 }); fork = { i: n, leg, pair: d.pair, way: null, size: null, no: h('div', { class: 'offer no' }, h('p', {}, h('b', {}, words.no), h('small', {}, words.secs(Math.round(lengthOf(0) / (speedAt(n) + 8))))), h('small', {}, words.raise(raiseAt(purse.noes + 1)))) }; signs.append(fork.no);
    // All that can be seen of the three ways is there before you choose.
    for (const o of d.pair) { const m = (q) => trail.middle(z + q, o.side, leg); o.rings = o.stopsAt.stops.map((q) => { const X = m(q.z) + q.x, Z = z + q.z, low = trail.y(X, Z); return { x: X, y: Math.max(trail.fall(Z) + q.u, low + o.size + .9), z: Z, r: o.size, tint: [...WHITE, .3], pulse: 0, state: null }; }); o.things2 = o.stopsAt.things.map((q) => ({ ...q, z: z + q.z, m: m(q.z), c: light(['#c9562d', '#1f5f8a', '#2f7a4a'][Math.floor(q.luck) % 3]) })); if (o.stopsAt.things.some((q) => q.kind === 'load')) for (const q of o.things2) trail.later(q.z, () => trail.put('crane', q.m + 13.4, q.z, 0, Math.PI, 1)); rings.push(...o.rings); things.push(...o.things2); hang(leg, o.side, o.stopsAt.nuts); post(o, m, z); }
    hang(leg, 0, row(PART - 34, 15, nutsOn(0), 9, .55)); mist(leg);
    look();
  }
  // Where the message waits and where it goes. The hook reaches in from the side; the box stands a little behind the last ring, so that you see the message fall into it.
  function post(o, m, z) {
    const a = o.rings[0], q = o.stopsAt.stops.at(-1), c = o.rings.at(-1), off = a.x - m(o.stopsAt.stops[0].z), s = (Math.sign(off) || 1) * (Math.abs(off) + a.r > 10.5 ? -1 : 1), reach = a.r + .9, x = a.x + s * reach, X = m(q.z + 19) + q.x - (Math.sign(q.x) || 1) * 3.4, Z = z + q.z + 19, low = trail.y(X, Z);
    posts.push((o.from = { hook: true, x, z: a.z, low: trail.y(x, a.z) - .3, top: a.y + 1.6, reach, s, at: [a.x, a.y, a.z], full: true, luck: rnd() * 6.28 }), (o.to = { x: X, z: Z, low: low - .3, top: Math.max(low + 2.2, c.y - 4.6), bump: 0 }));
  }
  function hang(leg, side, list) { for (const q of list) { const z = leg.z + q.z, x = trail.middle(z, side, leg) + q.x; nuts.push({ x, z, y: Math.max(trail.fall(z) + q.u, trail.y(x, z) + 2.6), side, leg, luck: rnd() * 6.28 }); } }
  // Fog lies in the hollows of the park and on the field, more of it in some skies than in others.
  const HAZY = { mist: 1, dusk: .6, gold: .5, snow: .45, rain: .4, noon: .12 };
  function mist(leg) { if (leg.kind === STREET) return; const name = DAY[(purse.cost - 1) % DAY.length]; for (const way of [-1, 0, 1]) if (rnd() < HAZY[name]) { const z = leg.z + PART + 4 + rnd() * 26; trail.later(z, () => trail.bank(trail.middle(z, way, leg), z)); } }
  // Half way through the parting the way you are on is the one you take.
  function choose() {
    const l = fork.leg, s = trail.apart(l.z + CHOOSE, l), way = clamp(Math.round((b.x - l.x) / s), -1, 1), o = way ? fork.pair.find((q) => q.side === way) : null, was = purse.noes, pay = purse.take(o); fork.way = way; quiet = w.t + .8; const end = l.z + lengthOf(o ? o.stops : 0);
    for (const q of fork.pair) if (q !== o) { q.el.classList.add('gone'); rings = rings.filter((r) => !q.rings.includes(r)); things = things.filter((t) => !q.things2.includes(t)); const e = q.el; setTimeout(() => e.remove(), 400); } { const e = fork.no; e.classList.add(o ? 'gone' : 'took'); setTimeout(() => e.remove(), 600); }
    trail.go(l, way, end); nuts = nuts.filter((q) => q.leg !== l || q.side === way);
    if (o) { hold = { o, pay, i: 0, el: o.el, end }; o.price.textContent = pay; o.el.classList.add('took'); setTimeout(() => o.el.classList.add('gone'), 220); setTimeout(() => o.el.remove(), 600); job.hidden = false; hold.chips = o.rings.map((_, i) => h('i', {}, sign(stopKind(i, o.stops)))); job.replaceChildren(h('b', {}, String(pay)), ` ${words.hold} `, h('span', { class: 'chips' }, hold.chips)); lay(o); air.deal(o.stops); on({ kind: 'agreed', pay, stops: o.stops, side: way, n }); once('deal', words.deal(pay, o.stops), 3400); }
    else { fast = 7; air.no(); on({ kind: 'no', n }); if (was < 2) once('no', words.refused(raiseAt(purse.noes)), 2600); }
    open(end, l.x + way * WIDE); fork.from = l;
  }
  // The sky changes by the clock, wherever the crow is, and flying costs more from then on.
  function dearer() { level = purse.cost; const name = DAY[(level - 1) % DAY.length]; skyFrom = sky; skyTo = SKIES[name]; skyT = 0; rate.textContent = words.rate(level); money.classList.remove('up'); void money.offsetWidth; money.classList.add('up'); air.later(name); say(words.dearer(level), 2600); }
  // Small lights from stop to stop.
  function lay(o) { let p = { x: b.x, y: b.y, z: b.z + 24 }; for (const r of o.rings) { const gap = r.z - p.z, k = Math.floor(gap / 9); for (let i = 1; i < k; i++) { const t = i / k, e = t * t * (3 - 2 * t), z = mix(p.z, r.z, t), mid = trail.middle(z, fork.way, fork.leg), m0 = trail.middle(p.z, fork.way, fork.leg), m1 = trail.middle(r.z, fork.way, fork.leg), x = mid + mix(p.x - m0, r.x - m1, e), y = Math.max(trail.fall(z) + mix(p.y - trail.fall(p.z), r.y - trail.fall(r.z), e), trail.y(x, z) + 2.4); lights.push({ x, y, z, got: 0 }); } p = r; } }

  /* ---------- Flying ---------- */
  function wish(dt) {
    const r = hold?.o.rings[hold.i]; let [vx, vy] = w.pointing(dt, clamp(r ? r.z - b.z : 60, 9, 60), .7);
    if (r) { const d = r.z - b.z; if (d > 0 && d < 70) { const ax = ((r.x - b.x) / d) * b.v, ay = ((r.y - b.y) / d) * b.v, near = Math.hypot(ax - vx, ay - vy) / b.v, k = clamp(1.25 - near * 5, 0, 1) * .35; vx = mix(vx, ax, k); vy = mix(vy, ay, k); } } return [vx, vy];
  }
  // How far to each side there is air at this place.
  function sides(z) { const l = trail.leg(z), room = trail.room(z), s = trail.apart(z, l); if (!l.parts) return [l.x - 26, l.x + 26]; const way = l.way; return way === undefined ? [l.x - s - room, l.x + s + room] : [l.x + way * s - room, l.x + way * s + room]; }
  function move(dt) {
    const was = b.z; let [vx, vy] = ending ? [b.vx * .98, b.y - trail.y(b.x, b.z) > 2.6 ? -7 : trail.fall(b.z + 1) * b.v - trail.fall(b.z) * b.v] : wish(dt); if (grip < 1) { const k = b.v / 30; vx = mix(-b.x * k, vx, grip); vy = mix((trail.fall(b.z + 30) + 15 - b.y) * k, vy, grip); }
    const [lo, hi] = sides(b.z + 12), floor = trail.y(b.x, b.z + 10) + (ending ? 1.2 : 2.1), roof = trail.fall(b.z) + 25; if (b.x < lo + 5) vx += clamp(lo + 5 - b.x, 0, 9) * 3.4; if (b.x > hi - 5) vx -= clamp(b.x - hi + 5, 0, 9) * 3.4; if (b.y < floor + 2.2 && !ending) vy = Math.max(vy, (floor + 2.2 - b.y) * 4); if (b.y > roof) vy = Math.min(vy, (roof - b.y) * 2);
    for (const q of trail.hard) { if (b.z > q.z1 + 2 || b.z < q.z0 - 34) continue; const u = b.y - trail.fall(b.z), mid = (q.u0 + q.u1) / 2; if (u > q.u0 - 1 && u < q.u1 + 1.4) vy += (u > mid ? 1 : -1) * 13; }
    if (fast > 0) fast -= dt; const lie = w.step(dt, vx, vy, ending ? 14 : speedAt(n) + (fast > 0 ? 11 : 0), w.t < 0); w.spin(dt, b); w.brush(dt, trail.soft, air);
    if (!ending && fork && fork.way === null && b.z >= fork.leg.z + CHOOSE) { lie(); return choose(); }
    for (const l of lights) if (!l.got && b.z >= l.z) { l.got = Math.hypot(b.x - l.x, b.y - l.y) < 3.4 ? 1 : -1; if (l.got > 0) { run++; l.t = w.t; air.light(run); } else run = 0; }
    for (const q of things) if (!q.hit && !ending && Math.abs(q.z - b.z) < q.r + 1 && Math.hypot(b.x - q.x, b.y - q.y, (b.z - q.z) * .8) < q.r + .55) { q.hit = true; b.vx += Math.sign(b.x - q.x || 1) * 13; b.vy += (b.y > q.y ? 1 : -1) * 6; b.v = Math.max(21, b.v - 9); shake = 1; purse.bump(); air.thud(); on({ kind: 'bump' }); flash(`\u2212${bumpAt(purse.t)}`, 'bad'); }
    for (const q of nuts) if (!q.got && q.z - b.z < 13 && q.z > b.z - 1.5) { const dx = b.x + (b.dx ?? 0) - q.x, dy = b.y + (b.dy ?? 0) - q.y, d = Math.hypot(dx, dy); if (d < 4.6) { const k = ease(7, dt); q.x += dx * k; q.y += dy * k; } if (q.z <= b.z + .4 && d < 2.3 && !ending) { q.got = true; more('nuts', words.nut); air.nut(purse.nuts); } }
    for (const q of things) if (!q.hit && !q.by && !ending && b.z > q.z + q.r) { q.by = true; if (Math.hypot(b.x - q.x, b.y - q.y) < q.r + 2.6) more('tricks', words.close); }
    const r = hold?.o.rings[hold.i]; if (r && !ending && was < r.z && b.z >= r.z) { const q = (r.z - was) / (b.z - was || 1), dx = b.x - b.vx * dt * (1 - q) - r.x, dy = b.y - b.vy * dt * (1 - q) - r.y; stop(Math.hypot(dx, dy) - r.r - .45); }
    lie();
  }
  function stop(by) {
    const { o, pay } = hold, r = o.rings[hold.i], ok = by <= 0, chip = hold.chips[hold.i]; r.state = ok; r.t = w.t; chip.className = ok ? 'ok' : 'miss';
    if (ok) { hold.i++; if (hold.i === 1) { o.from.full = false; hold.got = { t: 0, at: [...o.from.at] }; } if (b.trick) more('tricks', words.tricks[b.trick.kind]); air.stop(hold.i - 1, o.stops); w.sparks(r); b.v = Math.min(50, b.v + 4); on({ kind: 'stop', i: hold.i }); if (hold.i === o.stops) { loose.push({ p: claws(), from: claws(), to: o.to, t: 0 }); hold.got = null; purse.pay(pay); air.paid(); flash(`+${pay}`); job.classList.add('yours'); job.replaceChildren(h('b', {}, String(pay)), ` ${words.yours}`); on({ kind: 'paid', pay }); join(); clear(900); if (purse.paid === 1) setTimeout(() => { if (!ending) once('trick', { tilt: words.shake, touch: words.tap, mouse: words.click }[w.hand], 3200); }, 1500); } }
    else { if (hold.got) { loose.push({ p: claws(), v: [b.vx * .6, 1.5, b.v * .72], t: 0 }); hold.got = null; } purse.miss(); air.miss(); flash(words.missed(Math.max(1, Math.round(by))), 'bad small'); on({ kind: 'missed', pay }); for (const q of o.rings.slice(hold.i + 1)) q.state = false; lights = lights.filter((l) => l.got); fast = 9; clear(900); }
  }
  // The message: in the claws, on its way into the box, or lost and fluttering down.
  const claws = () => { const T = b.turn, k = -.58; return [b.x + (b.dx ?? 0) + T[3] * k, b.y + (b.dy ?? 0) + T[4] * k, b.z + (b.dz ?? 0) + T[5] * k]; };
  function mail(dt) {
    const L = [], T = stage.time, row = (p, turn, s) => L.push(p[0], p[1], p[2], turn, s, s, s, 0, 1, 1, 1, 0), D = stage.dots; posts = posts.filter((q) => q.z > b.z - 30);
    const near = posts.filter((q) => q.z < trail.front), P = near.flatMap((q) => [q.x, q.low, q.z, 0, 1, q.top - q.low, 1, 0, 1, 1, 1, 0]), A = near.filter((q) => q.hook).flatMap((q) => [q.x, q.top, q.z, q.s > 0 ? Math.PI : 0, q.reach, 1, 1, 0, 1, 1, 1, 0]), B = near.filter((q) => !q.hook).flatMap((q) => { q.bump = Math.max(0, q.bump - dt * 2.4); const S = 2, k = S * (1 + .22 * Math.sin(q.bump * 9) * q.bump); return [q.x, q.top, q.z, 0, S * 2 - k, k, S, 0, 1, 1, 1, 0]; });
    for (const q of near) if (q.full) { const w0 = Math.sin(T * 1.6 + q.luck), p = [q.at[0] + w0 * .1, q.at[1] + .1, q.at[2]]; row(p, w0 * .35, 2.2); D.put(...p, 7, 1.5, 1.2, .8, -.26 * smooth(260, 60, q.z - b.z)); }
    if (hold?.got) { const g = hold.got, to = claws(), k = smooth(0, .24, g.t += dt); row(to.map((e, i) => mix(g.at[i] + (i === 2 ? b.z - g.at[2] : 0), e, k)), Math.sin(T * 3.1) * .3 * k, mix(2.2, 1.05, k)); const to2 = hold.o.to; D.put(to2.x, to2.top + 1.6, to2.z, 9, 1.7, 1.15, .3, -.24); }
    loose = loose.filter((q) => q.p[2] > b.z - 24 && q.t < 6); for (const q of loose) { q.t += dt; if (q.to) { const k = Math.min(1, q.t / .6), e = [q.to.x, q.to.top + 1.7, q.to.z - .3]; q.p = q.from.map((a, i) => mix(a, e[i], i === 1 ? k * k : k) + (i === 1 ? Math.sin(k * 3.1416) * .9 : 0)); if (k >= 1) { q.t = 9; q.to.bump = 1; w.sparks({ x: e[0], y: e[1], z: e[2], r: .7 }, 16); air.nut(1); continue; } row(q.p, q.t * 5, mix(1.05, .9, k)); } else { const low = trail.y(q.p[0], q.p[2]) + .2; q.v[1] = Math.max(-3.4, q.v[1] - 9 * dt); q.v[0] *= 1 - dt * 1.4; q.v[2] *= 1 - dt * 1.4; if (q.p[1] > low) q.p = q.p.map((e, i) => e + q.v[i] * dt + (i === 0 ? Math.sin(q.t * 6) * 2.2 * dt : 0)); row(q.p, q.p[1] > low ? q.t * 4 : 1, 1.05); } }
    for (const [k, a] of [['letter', L], ['pole', P], ['arm', A], ['letterbox', B]]) part[k].fill(new Float32Array(a));
  }
  // A small thing earned on the way flies up to the purse.
  function more(kind, text) { const p = purse.extra(kind); on({ kind, pay: p, n: purse.n }); const s = stage.view ? stage.spot([b.x, b.y, b.z]) : { x: .5, y: .5 }, e = h('b', { class: 'tip' }, `+${p}`, h('small', {}, text)); e.style.setProperty?.('left', `${(s.x * 100 + [11, -11][tips++ % 2]).toFixed(1)}%`); e.style.setProperty?.('top', `${(s.y * 100).toFixed(1)}%`); signs.append(e); setTimeout(() => e.remove(), 1100); if (kind === 'tricks' && b.trick?.kind === 'roll') once('loop', words[w.hand === 'mouse' ? 'loop' : 'loopUp'], 3200); }
  // One button. Where you point decides what it does: up is a loop, down a dive, and anything else a roll.
  function act() { if (ending || w.t < 0) return; const [x, y] = w.spot(), kind = y > .42 ? 'loop' : y < -.42 ? 'dive' : 'roll', side = Math.sign(Math.abs(x) > .06 ? x : b.vx) || 1; if (!w.trick(b, kind, side)) return; air.trick(kind); mates.forEach((m, i) => { m.wait = { t: .16 * (i + 1), kind, side }; }); if (guest?.asked > 0) { const m = guest.m; guest = null; m.wait = { t: .1, kind, side }; more('tricks', words.together); air.caw(m.side); join(m); } }
  // Now and then a wild crow comes up from behind and flies beside you. It shows a trick; whoever answers it has a friend.
  function visit(dt) {
    if (!guest) { if (!ending && (alone += dt) > 16 && !fork?.way && w.t > 9) { alone = 0; const side = rnd() < .5 ? -1 : 1; guest = { t: 0, asked: 0, m: { x: b.x + side * 13, y: b.y + 5, z: b.z - 14, v: b.v, size: .86, beat: 0, flap: 1, bank: 0, turn: new Float32Array(9), wing: [0, 0, 0, 0], side, row: 1 } }; air.caw(side); } return; }
    guest.t += dt; if (guest.asked > 0) guest.asked -= dt; if (guest.t > 2.6 && !guest.shown) { guest.shown = true; guest.asked = 3.2; w.trick(guest.m, 'roll', guest.m.side); air.caw(guest.m.side); once('guest', words.guest, 2600); } if (guest.t > 8) guest.away = (guest.away ?? 0) + dt; if (guest.away > 2.4) guest = null;
  }
  function clear(ms) { hold = null; setTimeout(() => { if (!hold) { job.hidden = true; } job.classList.remove('yours'); }, ms); }
  // Whoever delivers does not fly alone for long.
  function join(m) { if (mates.length >= 7) return; const k = mates.length % 2 ? 1 : -1, row = Math.floor(mates.length / 2) + 1; mates.push(m ? Object.assign(m, { side: k, row }) : { x: b.x + k * 16, y: b.y + 7, z: b.z - 12, vx: 0, vy: 0, v: b.v, size: .8, beat: Math.random() * 6, flap: 1, bank: 0, turn: new Float32Array(9), wing: [0, 0, 0, 0], side: k, row }); air.mate(mates.length); }
  function follow(dt, now) { for (const m of mates) if (m.wait && (m.wait.t -= dt) < 0) { w.trick(m, m.wait.kind, m.wait.side); m.wait = null; } (guest ? [...mates, guest.m] : mates).forEach((m, i) => { const out = m === guest?.m ? (guest.away ?? 0) : 0, near = m === guest?.m ? 1 : 0; w.spin(dt, m); const T = near ? [b.x + m.side * (2.9 + out * 9) + Math.sin(now * .0009) * .4, b.y + .5 + out * 5 + Math.sin(now * .0012) * .3, b.z + 1.6 + Math.sin(now * .0006) * .6 + out * 5] : [b.x + m.side * (1.6 + 1.9 * m.row) + Math.sin(now * .0007 + i * 2) * .7, b.y - .7 + Math.sin(now * .001 + i) * .6 + m.row * .25, b.z + 3.2 - m.row * 1.5 + Math.sin(now * .0005 + i * 3) * .8], k = ease(2.6, dt), was = [m.x, m.y, m.z]; m.x += (T[0] - m.x) * k + b.vx * dt * .9; m.y += (T[1] - m.y) * k + b.vy * dt * .9; m.z += (T[2] - m.z) * k + b.v * dt; m.y = Math.max(m.y, trail.y(m.x, m.z) + 1); const v = [(m.x - was[0]) / dt, (m.y - was[1]) / dt, (m.z - was[2]) / dt]; m.bank += (clamp(-v[0] * .035, -.9, .9) - m.bank) * ease(5, dt); m.flap += ((v[1] > -1 ? .85 : .2) - m.flap) * ease(2, dt); m.beat += dt * (7 + 7 * m.flap); m.fold = Math.max(0, (m.fold ?? 0) - dt * 2); w.pose(m, v, now); }); }

  /* ---------- What the land plays ---------- */
  // Everything that stands along the way, in the order in which the crow comes by. The music makes its notes from it.
  let along = [], at = 0;
  function score() { along = []; at = 0; for (const [name, kind, tall] of SINGS) for (const r of trail.rows[name] ?? []) if (r[2] > b.z) along.push([r[2], r[0], kind, clamp(r[5] / tall, 0, 1)]); along.sort((p, q) => p[0] - q[0]); }
  function hear() {
    while (at < along.length && along[at][0] <= b.z) { const [, x, kind, high] = along[at++]; if (Math.abs(x - b.x) < 26) air.pass({ kind, side: clamp((x - b.x) / 18, -1, 1), high }); }
    const near = fork && fork.way === null && !ending ? smooth(hold ? 80 : 170, 20, fork.leg.z + CHOOSE - b.z) : 0;
    air.feel({ v: b.v, up: b.y - trail.fall(b.z), fold: b.fold, park: trail.park(b.z), street: trail.street(b.z), field: trail.field(b.z), sky: DAY[(purse.cost - 1) % DAY.length], fog: inFog, fork: near, low: purse.money <= 8 * purse.cost, holding: hold ? { i: hold.i, n: hold.o.stops } : null, alone: mates.length });
  }

  /* ---------- Looking ---------- */
  function see(dt, now) {
    const t = w.t, open = 1 - smooth(-1.5, .5, t); if (skyT < 1) { skyT = Math.min(1, skyT + dt / 9); sky = skyBetween(skyFrom, skyTo, skyT * skyT * (3 - 2 * skyT)); stage.light(sky); }
    const lists = trail.work(dt, b.z); if (lists) { for (const k in lists) part[k].fill(lists[k]); score(); } hear();
    { const row = new Float32Array([b.x, trail.fall(b.z) - 46, b.z + 1500, 0, 1, 1, 1, 0, 1, 1, 1, 0]); part.far.fill(row); } for (const kind of ['balloon', 'load']) { const a = things.filter((q) => q.kind === kind && q.z > b.z - 30), row = new Float32Array(a.length * 12); a.forEach((q, i) => { place(q); const grow = trail.front > q.z ? 1 : 0, s = (kind === 'load' ? 1.5 : 3.3) * grow; row.set([q.x, q.y, q.z, kind === 'load' ? stage.time * .3 + q.luck : 0, s, s, s, 0, ...q.c, 0], i * 12); }); part[kind].fill(row); }
    { const a = nuts.filter((q) => !q.got && q.z > b.z - 8 && q.z < b.z + 300 && q.z < trail.front), rows = new Float32Array(a.length * 12); a.sort((p, q) => p.z - q.z).forEach((q, i) => { rows.set([q.x, q.y + Math.sin(stage.time * 2 + q.luck) * .16, q.z, stage.time * 1.8 + q.luck, ...Array(3).fill(2 * smooth(-6, 3, q.z - b.z)), 0, 1, 1, 1, 0], i * 12); }); part.nut.fill(rows); nuts = nuts.filter((q) => q.z > b.z - 10); }
    visit(dt); if (mates.length || guest) follow(Math.max(dt, .001), now); shake = Math.max(0, shake - dt * 2.6);
    const { eye, to, up, f, r, bob } = w.eye(dt, now, { open, away: ending ? smooth(0, 2.6, t - ending) : 0, mind(eye) {
      for (const q of trail.hard) { const far = Math.abs(eye[2] - (q.z0 + q.z1) / 2), k = smooth(22, 7, far), base = trail.fall(eye[2]); if (k > 0) eye[1] = b.y - trail.fall(b.z) < (q.u0 + q.u1) / 2 ? Math.min(eye[1], base + mix(16, 6.5, k)) : Math.max(eye[1], base + mix(6, 11.4, k)); }
      if (trail.street(eye[2]) > .5) { const [lo, hi] = sides(eye[2]); eye[0] = clamp(eye[0], lo - .3, hi + .3); } if (shake) { eye[0] += Math.sin(now * .09) * .22 * shake; eye[1] += Math.sin(now * .11) * .18 * shake; } return eye;
    } });
    w.ribbon(f, r, 1 - smooth(-1.4, .2, t)); stage.dots.clear(); stage.lines.clear(); lights = lights.filter((l) => l.z > b.z - 20); for (const l of lights) w.lamp(l); mail(dt); hint(); for (const q of nuts) if (!q.got && q.z - b.z < 190 && q.z < trail.front) stage.dots.put(q.x, q.y, q.z, 3.4, 1.2, .62, .1, -.3);
    haze(dt); w.specks(dt, trail.bulbs); w.strings(trail.strung);
    const now1 = hold?.o.rings[hold.i]; rings = rings.filter((q) => q.z > b.z - 16); for (const q of rings) { const since = q.t === undefined ? 0 : t - q.t, d = q.z - b.z; q.pulse = q === now1 ? .3 + .3 * Math.sin(now * .006) : q.state ? Math.max(0, 1.6 - since * 1.3) : 0; q.tint = q.state === false ? [...RED, q.t === undefined ? .15 : .9] : q.state ? [...mul(ORANGE, 1.15), Math.max(0, .95 - since * .7)] : q === now1 ? [...mul(ORANGE, 1.5), clamp(1.3 - d / 700, .4, 1)] : [...WHITE, .34 * smooth(420, 300, d)]; }
    stage.time += dt; b.y += bob; stage.draw({ eye, to, up, tall: w.cam.fov, b, mates: guest ? [...mates, guest.m] : mates, fog: inFog, rings: rings.filter((q) => q.z > eye[2] && q.z < trail.front), flash: clamp(-1.1 - t, 0, 1) * 2 }); b.y -= bob; { const k = hold ? stopKind(hold.i, hold.o.stops) : ''; if (k !== kind1) { kind1 = k; mark.replaceChildren(...(k ? [sign(k)] : [])); } } w.number(mark, now1, null); w.circle(aim, now1); paint();
    if (tell > 1e9 && w.hand !== told) greet(); if (w.asked && tell > 1e9 && t > 1.8) tell = 1; if (tell && performance.now() > tell) { line.classList.remove('on'); tell = 0; }
  }
  // Before you choose, small lights on the ground show the way you are on.
  function hint() { if (!fork || fork.way !== null || !(fork.out > .3)) return; const l = fork.leg, way = fork.lead ?? 0, end = l.z + PART + 40; for (let z = Math.max(l.z, Math.ceil((b.z + 16) / 6) * 6); z < end; z += 6) { const x = trail.middle(z, way, l), k = fork.out * smooth(end, end - 50, z) * smooth(b.z + 12, b.z + 34, z); stage.dots.put(x, trail.y(x, z) + .55, z, 1.5, ...mul(ORANGE, 2.2), -.62 * k); } }
  // The fog, far pieces first, and what it does to the eye that is in it. The wings tear small pieces out of it.
  function haze(dt) {
    inFog += (trail.inside(b) - inFog) * ease(3.2, dt); const P = stage.puffs, E = w.cam.eye ?? [0, 0, 0]; P.clear(); const list = trail.fog.filter((q) => q.z > b.z - 14 && q.z < b.z + 330 && q.z < trail.front).sort((p, q) => q.z - p.z).slice(0, 66);
    for (const q of list) for (const [x, y] of CARD) P.put(q.x + Math.sin(stage.time * .12 + q.k * 9) * 1.4, q.y, q.z, q.r, x, y, q.a, q.k); if (inFog > .1 && (wisp += dt) > .03) { wisp = 0; for (const k of [-1, 1]) wisps.push({ x: b.x + k * 1.15, y: b.y + .05, z: b.z - .2, vx: k * .9 + b.vx * .2, k: Math.random(), t: 0, a: Math.min(.4, inFog) }); } wisps = wisps.filter((q) => (q.t += dt) < 1.3); for (const q of wisps) { q.x += q.vx * dt; q.z += b.v * .3 * dt; const u = q.t / 1.3; for (const [x, y] of CARD) P.put(q.x, q.y + u * .3, q.z, .25 + u * 1.5, x, y, q.a * (1 - u) * 1.6, q.k); }
  }
  // Where a thing in the way is right now.
  function place(q) { const T = stage.time; if (q.kind === 'load') { const a = Math.sin(T * .95 + q.luck); q.x = q.m + a * q.swing; q.y = trail.fall(q.z) + q.u + (1 - Math.cos(a * .9)) * 2.2; q.r = 1.9; } else { q.x = q.m + Math.sin(T * .42 + q.luck) * q.swing; q.y = trail.y(q.x, q.z) + q.u + Math.sin(T * .7 + q.luck) * 1.6; q.r = 3.3; } }
  // What a sign means is said when it shows for the first time, before the choice.
  function teach(f) { f.told = true; if (f.pair.some((o) => o.things)) once('things', [sign('thing'), words.things], 4200); }
  // The three signs side by side, in the order of the ways, and never one over another.
  const SIDE = 8, seats = [0, 1, 2].map(() => ({ x: 0, y: 0, k: 1, w: 0 }));
  function paint() {
    const W = root.clientWidth, H = root.clientHeight, m = Math.ceil(purse.money); if (cash.textContent !== String(m)) { cash.textContent = String(m); const low = m <= 8 * purse.cost; money.classList.toggle('low', low); if (low && m > 0 && !ending && purse.t - beep > .9) { beep = purse.t; air.bell(330, 0, .06, .3); } } total.lastChild.textContent = String(purse.earned);
    // The offers hang in the corner until their fork is near. Then they fly out and take their place over the ways.
    const near = fork ? fork.leg.z + PART - b.z : 1e9, put = (el, x, y, k) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${k.toFixed(3)})`; };
    // The sign that is lit is the way the crow is heading for, not the one it is nearest to: that one was wrong for one choice in five.
    if (fork) { fork.out = clamp((fork.out ?? 0) + (near < (hold ? 150 : 268) ? .03 : 0), 0, 1); const e = fork.out * fork.out * (3 - 2 * fork.out), over = fork.leg.z + PART - 8, until = fork.leg.z + CHOOSE, lead = fork.way ?? clamp(Math.round((b.x + (b.vx / b.v) * clamp(until - b.z, 0, 35) - fork.leg.x) / trail.apart(until, fork.leg)), -1, 1); fork.lead = lead;
      if (e > .95 && !fork.told && !ending) teach(fork);
      const tight = W < 640, top = tight ? 168 : 118, all = [fork.pair.find((o) => o.side < 0), null, fork.pair.find((o) => o.side > 0)]; let free = 2 * SIDE;
      all.forEach((o, i) => { const el = o ? o.el : fork.no, r = seats[i], p = stage.spot([trail.middle(over, i - 1, fork.leg), trail.fall(over) + 13, over]); if (!el.isConnected) signs.append(el); if (o) o.price.textContent = String(priceOf(o, purse.noes)); r.k = clamp(40 / Math.max(p.far, 1) + .62, .74, tight ? 1 : 1.2); r.x = p.x * W; r.y = clamp(p.y * H, top, H * .8); r.w = (el.offsetWidth || 90) * r.k / 2 + 4; free += r.w * 2; });
      const [ax, ay] = w.spot(); let used = SIDE, edge = SIDE, under = false;
      all.forEach((o, i) => { const el = o ? o.el : fork.no, r = seats[i]; r.x = Math.max(clamp(r.x, used + r.w, Math.max(used + r.w, W - (free - used) + r.w)), edge + r.w); edge = r.x + r.w; used += r.w * 2; under ||= e > .5 && Math.abs((ax * .5 + .5) * W - r.x) < r.w + 14 && Math.abs((.5 - ay * .5) * H - r.y) < 46 * r.k;
        if (o) { const slot = slots[i ? 1 : 0].getBoundingClientRect?.() ?? { left: 0, top: 0, width: 0, height: 0 }; put(el, mix(slot.left + slot.width / 2, r.x, e), mix(slot.top + slot.height / 2, r.y, e), mix(.62, r.k, e)); el.classList.toggle('far', !(fork.out > 0)); } else { el.style.opacity = String(e); put(el, r.x, r.y, r.k); } el.classList.toggle('on', e > .9 && lead === i - 1); });
      aim.classList.toggle('under', under || w.t < quiet); } mark.classList.toggle('under', w.t < quiet);
    // What comes next, small, in the corner. While a choice is open, that is the fork after it, with the prices it has on the way you are on: straight on means no, and lifts them.
    const far = fork && !(fork.out > 0), later = far ? fork : deals[0], noes = far || fork?.way !== null ? purse.noes : fork.out > .9 && !fork.lead ? purse.noes + 1 : 0, key = later ? `${later.i} ${noes}` : ''; if (key !== shown) { shown = key; next.classList.toggle('more', noes > 0); slots.forEach((s, i) => { const o = later?.pair[i]; s.replaceChildren(...(o ? [h('div', { class: 'offer small' }, h('b', {}, String(priceOf(o, noes))), h('span', { class: 'dots' }, o.secs, Array.from({ length: o.things }, () => sign('thing'))))] : [])); }); }
  }

  /* ---------- From the start to the landing ---------- */
  look(); open(trail.legs[0].z + 230, 0); trail.plant();
  const fit = () => stage.size(root.clientWidth || innerWidth, root.clientHeight || innerHeight, devicePixelRatio || 1), off = w.listen({ rest, fit, act, ready: () => w.t > -.6 });
  let finish = () => {}; const result = () => ({ earned: purse.earned, paid: purse.paid, missed: purse.missed, refused: purse.refused, hits: purse.hits, nuts: purse.nuts, tricks: purse.tricks, secs: purse.t, left, out });
  function land(why = words.empty) { if (ending) return; ending = w.t; out = why === words.empty; root.classList.add('landed'); if (hold) { left = hold.pay; purse.miss(); on({ kind: 'missed', pay: hold.pay }); hold = null; } air.miss(); say(why, 9000, 'big'); on({ kind: 'landed', ...result() }); }
  function rest(yes) { if (done || ending || yes === w.paused) return; w.paused = yes; stopped.hidden = !yes; root.classList.toggle('paused', yes); if (yes || !music()) air.hush(true); else air.wake(); if (yes) { stopped.replaceChildren(h('p', {}, words.paused), h('button', { type: 'button', class: 'go', onclick: () => rest(false) }, words.on), h('button', { type: 'button', class: 'plain', onclick: () => { rest(false); w.asked = true; ready = 1; land(words.gave); } }, words.leave), ...(w.other === null ? [] : [h('button', { type: 'button', class: 'plain', onclick: () => { w.change(); rest(false); } }, w.other ? words.byTilt : words.byHand)])); stopped.querySelector('button').focus(); } else { last = 0; w.tilt?.centre(); root.focus({ preventScroll: true }); } }
  // One moment of the game, for the clock on the page and for the tools that play without one.
  function step(dt, now) { w.t += dt; if (w.asked && w.t > -.3) grip = Math.min(1, grip + dt * 1.1); if (w.t > 0 && !ending && !purse.fly(dt * (w.asked ? 1 : 0))) land(); if (purse.cost > level && !ending) dearer(); const k = Math.max(1, Math.ceil(dt / .018)); for (let i = 0; i < k; i++) move(dt / k); see(dt, now); }
  return { root, stage, trail, bird: b, steer, purse, step, land, mates, get t() { return w.t; }, get hold() { return hold; }, get fork() { return fork; }, get nuts() { return nuts; }, act, get things() { return things; }, get deals() { return deals; }, get over() { return ending && w.t - ending > 3; }, asked() { w.asked = true; }, fit,
    go: () => new Promise((resolve) => {
      fit(); greet(); air.start(); root.focus({ preventScroll: true }); let said = false; finish = () => { if (done) return; done = w.over = true; live = false; off(); air.end(); resolve(result()); };
      const tick = (now) => {
        if (!live) return; if (stage.dead) return finish(); requestAnimationFrame(tick); if (w.paused) return;
        const real = last ? now - last : 16; last = now; let dt = Math.min(real, 60) / 1000; if (stage.pace(real)) fit();
        ready = clamp(ready + (w.asked ? dt * 3 : w.t > .25 ? -dt * 4 : 0), 0, 1); dt *= mix(.05, 1, ready);
        step(dt, now); if (!said && w.t > .1) { said = true; root.classList.add('on'); } if (ending && w.t - ending > 3.2) finish();
      };
      requestAnimationFrame(tick);
    }), close() { live = false; if (!done) { done = w.over = true; off(); air.end(); } stage.drop(); root.remove(); } };
}
