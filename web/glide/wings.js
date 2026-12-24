// What every flight shares: the hand that steers, how the crow moves and lies in the air, the eye that follows it, and what trails behind.
import { add, clamp, cross, mix, mul, smooth, unit } from './gl.js';
import { ORANGE } from './stage.js';
import { allow, Tilt, want, wanted } from './tilt.js';

export const WHITE = [1, 1, 1], RED = [.75, .02, .05], ease = (k, dt) => 1 - Math.exp(-k * dt);
const KEYS = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' };

export class Wings {
  constructor({ root, stage, land, z, up, v = 33, few = false }) {
    Object.assign(this, { root, stage, land, few, t: 0, asked: false, over: false, paused: false, trail: [], bits: [], steer: { x: 0, y: 0, from: null, kind: 'mouse', keys: new Set() } });
    const b = this.b = { x: 0, y: land.fall(z) + up, z, vx: 0, vy: 0, v, size: .92, bank: 0, pitch: 0, beat: 0, flap: 1, fold: 0, fan: 0, turn: new Float32Array(9), wing: [0, 0, 0, 0] };
    this.cam = { x: 0, y: b.y + 3, z: z - 8, yaw: 0, dip: 0, roll: 0, fov: 1 };
    this.motes = Array.from({ length: Math.round((stage.most ?? stage.sky.motes.n) * (few ? .5 : 1)) }, (_, i) => [((i * 7.31) % 1) || .37, (i * .618) % 1, (i * .7548) % 1, (i * .41) % 1].map((e, k) => (k === 0 ? (i * .5698) % 1 : e)));
  }

  /* ---------- Hands ---------- */
  // `rest(yes)` stops and starts the flight; `ready()` says whether the mouse already counts. Gives back what takes it all away again.
  listen({ rest, ready = () => true, fit, act = null }) {
    const { root, steer } = this; let tap = null; const coarse = matchMedia('(pointer: coarse)').matches, tilt = (this.tilt = coarse ? new Tilt({ shaken: () => trick() }).start() : null); const trick = () => { if (act && !this.paused && this.asked) act(); };
    const down = (e) => { const k = KEYS[e.key]; if (e.key === 'Escape' || e.key === 'p') { rest(!this.paused); e.preventDefault(); return; } if (act && e.key === ' ' && !e.target.closest?.('button')) { e.preventDefault(); if (!e.repeat) trick(); return; } if (!k || this.paused) return; e.preventDefault(); steer.kind = 'keys'; steer.keys.add(k); this.asked = true; }, upKey = (e) => { const k = KEYS[e.key]; if (k) steer.keys.delete(k); };
    const point = (e) => { if (this.paused || e.target.closest?.('button')) return; const r = root.getBoundingClientRect(); if (e.pointerType === 'mouse') { if (e.type === 'pointerdown') return trick(); steer.kind = 'mouse'; steer.x = ((e.clientX - r.left) / r.width) * 2 - 1; steer.y = 1 - ((e.clientY - r.top) / r.height) * 2; if (ready()) this.asked = true; return; }
      if (e.type === 'pointerdown') { if (steer.from) return trick(); tap = { at: performance.now(), x: e.clientX, y: e.clientY }; steer.id = e.pointerId; steer.from = [e.clientX, e.clientY]; if (steer.kind !== 'tilt') { steer.kind = 'touch'; steer.x = steer.y = 0; } } else if (steer.from && e.pointerId === steer.id) { if (steer.kind === 'tilt' && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 14) return; steer.kind = 'touch'; this.asked = true; const k = Math.min(r.width, r.height) * .3; steer.x = clamp((e.clientX - steer.from[0]) / k, -1, 1); steer.y = clamp((steer.from[1] - e.clientY) / k, -1, 1); } };
    const lift = (e) => { if (e.pointerType !== 'mouse' && e.pointerId === steer.id) { steer.from = null; if (tap && performance.now() - tap.at < 220 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 14) trick(); steer.x = steer.y = 0; if (coarse) allow(); } }, hide = () => { if (document.hidden && !this.over) rest(true); };
    const off = []; for (const [who, what, fn] of [[window, 'keydown', down], [window, 'keyup', upKey], [window, 'blur', () => steer.keys.clear()], [root, 'pointerdown', point], [root, 'pointermove', point], [root, 'pointerup', lift], [root, 'pointercancel', lift], [document, 'visibilitychange', hide], [window, 'resize', fit]]) { who.addEventListener(what, fn); off.push(() => who.removeEventListener(what, fn)); }
    return () => { tilt?.stop(); off.forEach((f) => f()); };
  }
  // A phone that is tilted steers by itself. A finger that drags takes over for as long as it is down.
  leaning() { const { tilt, steer } = this; if (!tilt?.live || !wanted()) return; tilt.waiting = !this.asked; if (steer.from && steer.kind === 'touch') return; if (steer.kind !== 'tilt') { steer.kind = 'tilt'; tilt.centre(); } steer.x = tilt.x; steer.y = tilt.y; if (this.t > -.6 && Math.hypot(tilt.x, tilt.y) > .12) this.asked = true; }
  get hand() { return this.steer.kind === 'tilt' ? 'tilt' : matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'; }
  // Between tilting and dragging, for the card that comes up in a pause. Null where a phone cannot do it.
  get other() { return this.tilt?.live || (this.tilt && !wanted()) ? !wanted() : null; }
  change() { const yes = !wanted(); want(yes); if (yes) { this.tilt?.listen(); allow(); this.tilt?.centre(); } else { Object.assign(this.steer, { kind: 'touch', x: 0, y: 0, from: null }); this.tilt.live = false; } }
  // The small circle on the screen. A mouse carries it; a finger or the keys push it away from straight ahead.
  spot() { const { steer, stage, land, b } = this; if (steer.kind === 'mouse' || !stage.view) return [steer.x, steer.y]; const p = stage.spot([b.x, b.y + (land.fall(b.z + 40) - land.fall(b.z)), b.z + 40]); return [clamp(p.x * 2 - 1 + steer.x * .8, -.95, .95), clamp(1 - p.y * 2 + steer.y * .6, -.9, .9)]; }
  // Where you point is where it goes: to the point under the small circle, `far` metres ahead. Whoever points at a stop flies through it.
  pointing(dt, far, wide = .62) {
    this.leaning();
    const { steer, stage, land, b, cam } = this;
    if (steer.kind === 'keys') { const k = (a, c) => (steer.keys.has(a) ? 1 : 0) - (steer.keys.has(c) ? 1 : 0); steer.x += (k('r', 'l') * .85 - steer.x) * ease(6, dt); steer.y += (k('u', 'd') * .85 - steer.y) * ease(6, dt); }
    const [mx, my] = this.spot(), slope = (land.fall(b.z + 12) - land.fall(b.z - 2)) / 14; if (!cam.eye || !stage.cam) return [0, slope * b.v];
    const { r, u, f } = stage.cam, [lx, ly] = stage.lensAt, d = [0, 1, 2].map((i) => f[i] + r[i] * mx * lx + u[i] * my * ly), k = (b.z + far - cam.eye[2]) / Math.max(d[2], .2);
    return [clamp((cam.eye[0] + d[0] * k - land.bend(b.z + far) - b.x) / far, -wide, wide) * b.v, clamp((cam.eye[1] + d[1] * k - b.y) / far, slope - .5, slope + .5) * b.v];
  }

  /* ---------- Tricks ---------- */
  // A roll, a loop or a dive. It turns the body and hardly the way, so that nobody misses a stop because of it.
  trick(b, kind, side = 1) { if (b.trick) return false; b.trick = { kind, side, t: 0, for: { roll: .85, loop: 1.2, dive: .95 }[kind] }; return true; }
  spin(dt, b) {
    const q = b.trick; if (!q) { b.spin = b.over = b.dx = b.dy = b.dz = 0; return; } q.t += dt; const k = Math.min(1, q.t / q.for), e = k * k * (3 - 2 * k), a = e * 6.2832; b.spin = b.over = b.dx = b.dy = b.dz = 0; b.flap = Math.min(b.flap, .25);
    if (q.kind === 'roll') { b.spin = -q.side * a; b.dx = q.side * Math.sin(a) * .7; b.dy = (1 - Math.cos(a)) * .55; b.fold = Math.max(b.fold ?? 0, Math.sin(k * 3.1416) * .45); } else if (q.kind === 'loop') { b.over = a; b.dy = (1 - Math.cos(a)) * 2.3; b.dz = Math.sin(a) * 2.1; } else { b.fold = Math.max(b.fold ?? 0, Math.sin(k * 3.1416)); b.dy = -Math.sin(k * 3.1416) * .9; if (k < .5) b.v += 17 * dt; }
    if (k >= 1) b.trick = null;
  }

  /* ---------- In the air ---------- */
  // One small step with the speed it wants to have. `calm` is the speed it settles at; `lift` keeps the wings beating.
  step(dt, vx, vy, calm, lift = false) {
    const { b, land } = this, k = ease(5.2, dt); b.ax = (vx - b.vx) * k / dt; b.vx += (vx - b.vx) * k; b.vy += (vy - b.vy) * k; const own = b.vy - (land.fall(b.z + 1) - land.fall(b.z)) * b.v;
    // Down is fast, up is slow, and the hill itself gives speed.
    b.v += (-b.vy * .62 - (b.v - calm) * .5) * dt; b.v = clamp(b.v, 21, 50); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.v * dt; b.y = Math.max(b.y, land.y(b.x, b.z) + 1.3); return () => this.lie(dt, own, lift);
  }
  // How the body lies in the air.
  lie(dt, own, lift) { const b = this.b, bank = clamp(-b.vx * .028 - b.ax * .011, -1.05, 1.05); b.bank += (bank - b.bank) * ease(7, dt); b.pitch += (Math.atan2(b.vy, b.v) - b.pitch) * ease(9, dt); b.flap += ((own > .8 || b.v < 27 || lift ? 1 : clamp(.12 + own * .12, 0, 1)) - b.flap) * ease(3.2, dt); b.fold += (clamp((-own - 3) / 9, 0, .8) - b.fold) * ease(4, dt); b.fan += (clamp(Math.abs(b.bank) * .8 + (own > 3 ? .4 : 0), 0, 1) - b.fan) * ease(5, dt); b.beat += dt * (6 + 9 * b.flap); }
  // A tree is soft: it slows the crow, pushes it out and loses some leaves.
  brush(dt, trees, air) { const b = this.b; for (const c of trees) { const dz = c.z - b.z; if (dz > c.r + 1 || dz < -c.r) continue; const dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx / c.r, dy / c.h, dz / c.r); if (d < 1) { const s = Math.sign(dx) || 1; b.vx += s * 34 * (1 - d) * dt * 3; b.v = Math.max(22, b.v - 40 * dt); if (!c.hit) { c.hit = true; air.leaves(); for (let i = 0; i < 16; i++) this.bits.push({ p: [b.x, b.y, b.z], v: [(Math.random() - .5) * 13, Math.random() * 6, b.v * .7 + (Math.random() - .5) * 13], c: c.c.map((v) => v * 1.4), s: .16 + Math.random() * .14, t: 0, max: 1.4, g: -3.5 }); } } } }
  // Sparks from the rim of a stop.
  sparks(r, n = 34) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; this.bits.push({ p: [r.x + Math.cos(a) * r.r, r.y + Math.sin(a) * r.r, r.z], v: [Math.cos(a) * 5, Math.sin(a) * 5, this.b.v * .55 + Math.random() * 9], c: mul(ORANGE, 2.4), s: .28, t: 0, max: 1.3, g: -1, glow: true }); } }

  /* ---------- Looking ---------- */
  // The eye flies behind the crow. `open` 1 looks at it from the side, `away` stays back at the end; `mind` keeps the eye out of walls and bridges.
  eye(dt, now, { open = 0, away = 0, won = false, mind = (eye) => eye }) {
    const { b, cam, land } = this, tall = (innerHeight > innerWidth ? 1.24 : 1.02) + clamp((b.v - 32) * .0065, -.05, .12), back = innerHeight > innerWidth ? 9.2 : 7.6, late = ease(5.5, dt), slope = (land.fall(b.z + 16) - land.fall(b.z)) / 16;
    cam.x += (b.x - cam.x) * ease(6.5, dt); cam.y += (b.y - cam.y) * ease(7.5, dt); cam.yaw += (clamp(b.vx / b.v, -.6, .6) * .42 - cam.yaw) * late; cam.dip += (clamp(b.vy / b.v - slope, -.5, .5) * .42 + slope * .82 - cam.dip) * late; cam.roll += (b.bank * -.13 - cam.roll) * ease(4, dt); cam.fov += (tall - cam.fov) * ease(4, dt);
    const a = open * 1.75, d = mix(back, 6.2, open) + away * (won ? 9 : 5), sx = Math.sin(a) * d, sz = -Math.cos(a) * d;
    let eye = [cam.x - cam.yaw * 5 + sx, cam.y + mix(3.5, 1.1, open) - away * (won ? 4.5 : -3) - cam.dip * 3.4, b.z + sz]; const ground = land.y(eye[0], eye[2]) + .9; eye[1] = Math.max(eye[1], ground); eye = mind(eye);
    const ahead = [cam.x + cam.yaw * 24, cam.y - .5 + cam.dip * 24, b.z + 24], close = [b.x, b.y + .3, b.z + .6], w = Math.max(smooth(0, .3, open), away * .8), at = ahead.map((v, i) => mix(v, close[i], w)), bent = (p) => [p[0] + land.bend(p[2]), p[1], p[2]];
    eye = bent(eye); cam.eye = eye; const up = unit([Math.sin(cam.roll), Math.cos(cam.roll), 0]);
    return { eye, to: bent(at), up, ...this.pose(b, [b.vx, b.vy, b.v], now) };
  }
  // How a crow is turned, and where its wings are in this moment.
  pose(b, v, now) {
    const f0 = unit(v), r0 = unit(cross([0, 1, 0], f0)), v0 = cross(f0, r0), o = b.over ?? 0, f = add(mul(f0, Math.cos(o)), mul(v0, Math.sin(o))), u0 = add(mul(v0, Math.cos(o)), mul(f0, -Math.sin(o))), bank = b.bank + (b.spin ?? 0), c = Math.cos(bank), s = Math.sin(bank), r = add(mul(r0, c), mul(u0, s)), u = add(mul(u0, c), mul(r0, -s)); b.turn.set([...r, ...u, ...f]);
    const beat = Math.sin(b.beat), late = Math.sin(b.beat - 1.05), up = .16 + Math.sin(now * .0013) * .03, fold = b.fold ?? 0; b.wing = [up + beat * .62 * b.flap - fold * .1, up * .4 + late * .95 * b.flap - .06, fold, b.fan ?? 0]; return { f, r, bob: -beat * .11 * b.flap };
  }
  // The orange line on the map, up here a long scarf in the wind. `far` 1 shows all of it, 0 keeps it short enough not to hang in front of the eye.
  ribbon(f, r, far = 0) {
    const { b, trail, stage } = this; trail.unshift({ p: add([b.x + (b.dx ?? 0), b.y + (b.dy ?? 0), b.z + (b.dz ?? 0)], add(mul(f, -.62 * b.size), [0, .02, 0])), r: [...r], t: stage.time }); while (trail.length > 2 && trail[0].p[2] - trail[trail.length - 1].p[2] > 24) trail.pop();
    const R = stage.ribbon; R.clear(); const z0 = trail[0].p[2], long = mix(4.6, 23, far), n = trail.findIndex((q) => z0 - q.p[2] > long) + 1 || trail.length; let was = null; for (let i = 0; i < n; i++) { const q = trail[i], l = z0 - q.p[2], k = l / long, wave = Math.sin(l * .85 - stage.time * 7) * .3 * smooth(.02, .5, k), lift = Math.sin(l * .62 - stage.time * 5.2 + 1) * .3 * smooth(.02, .5, k) - k * .35, w = mix(.04, .085 + long * .003, smooth(0, .25, k)) * (1 - smooth(.45, 1, k) * .8), tw = Math.sin(l * .5 - stage.time * 4) * .9 * smooth(0, .4, k), side = unit([q.r[0] * Math.cos(tw), q.r[1] * Math.cos(tw) + Math.sin(tw), q.r[2]]), p = [q.p[0] + wave, q.p[1] + lift, q.p[2]], nn = was ? unit(cross(side, [was[0] - p[0], was[1] - p[1], was[2] - p[2]])) : [0, 1, 0], c = [...ORANGE.map((v) => v * 1.25), 1]; R.put(p[0] - side[0] * w, p[1] - side[1] * w, p[2] - side[2] * w, ...nn, ...c); R.put(p[0] + side[0] * w, p[1] + side[1] * w, p[2] + side[2] * w, ...nn, ...c); was = p; }
  }
  // Bulbs, what drifts in the air, and what flies off.
  specks(dt, bulbs) {
    const { b, bits, stage } = this, D = stage.dots, m = stage.sky.motes, L = stage.lines, T = stage.time;
    for (const p of bulbs) { const d = p[2] - b.z; if (d < 240 && d > -10) D.put(p[0], p[1], p[2], .17 + stage.sky.lit * .35, 3.2, 2, .9, stage.sky.lit > .3 ? -1 : .9); }
    const box = [46, 24, 60], many = m.n * (this.few ? .5 : 1); this.motes.forEach(([a, c, e, g], i) => { if (i >= many) return; const p = [a, c, e].map((v, k) => { const o = [b.x, b.y, b.z + 20][k] - box[k] / 2, w = v * box[k] + m.wind[k] * T * (.6 + g) + (k < 2 ? Math.sin(T * (.7 + g) + i) * .5 : 0) - o; return o + (((w % box[k]) + box[k]) % box[k]); }); if (m.long) { L.put(p[0], p[1], p[2], 0, 1, 0, ...m.c, .16); L.put(p[0] - .02, p[1] + .55, p[2] + .06, 0, 1, 0, ...m.c, 0); } else D.put(p[0], p[1], p[2], m.size * (.6 + g), ...m.c, .75); });
    for (let i = bits.length - 1; i >= 0; i--) { const q = bits[i]; q.t += dt; if (q.t > q.max) { bits.splice(i, 1); continue; } q.v[1] += q.g * dt; q.p = add(q.p, mul(q.v, dt)); q.v = mul(q.v, Math.exp(-1.1 * dt)); D.put(...q.p, q.s, ...q.c, (q.glow ? -1 : 1) * (1 - q.t / q.max)); }
  }
  // One light on the way: taken, it flies off; untouched, it hangs there with a dark rim.
  lamp(l) { const D = this.stage.dots, d = l.z - this.b.z; if (d > 260 || d < -14) return; if (l.got > 0) { const k = clamp((this.t - l.t) * 2.4, 0, 1); if (k < 1) D.put(l.x, l.y + k * 1.6, l.z + k * 14, .4 + k * .5, ...mul(ORANGE, 2.2), -(1 - k)); } else if (!l.got) { const a = clamp((260 - d) / 90, 0, .95); D.put(l.x, l.y, l.z, .52, .012, .016, .026, a * .7); D.put(l.x, l.y, l.z, .38, 1.6, 1.6, 1.6, a); } }
  // The strings of the kites.
  strings(list) { const L = this.stage.lines, T = this.stage.time; for (const [x, y, z, l, px, py, pz] of list) { if (z - this.b.z > 260 || z - this.b.z < -20) continue; const k = l * 40; L.put(x + Math.sin(T * .5 + k) * 5, y + Math.sin(T * .8 + k * 2) * 2.4, z + Math.cos(T * .4 + k) * 3, 0, 1, 0, 1, 1, 1, .5); L.put(px, py, pz, 0, 1, 0, 1, 1, 1, .3); } }
  // Puts the small circle where the hand points. It fills with colour when it lies on the stop: this is the right way.
  circle(aim, r) { aim.hidden = this.steer.kind !== 'mouse' && this.t < -.3; if (aim.hidden) return; const { root, stage } = this, W = root.clientWidth, H = root.clientHeight, [x, y] = this.spot(); aim.style.transform = `translate(${((x * .5 + .5) * W).toFixed(1)}px, ${((.5 - y * .5) * H).toFixed(1)}px) translate(-50%, -50%)`; if (!r) return aim.classList.remove('good'); const s = stage.spot([r.x, r.y, r.z]), e = stage.spot([r.x, r.y + r.r, r.z]); aim.classList.toggle('good', Math.hypot((s.x - x * .5 - .5) * W, (s.y - .5 + y * .5) * H) < Math.max(12, Math.abs(e.y - s.y) * H * .8)); }
  // The number that hangs in a stop, and stays at the edge of the screen when the stop is outside.
  number(mark, r, n) { const { root, stage, b } = this, W = root.clientWidth, H = root.clientHeight; mark.hidden = !r || this.t < .2 || r.z - b.z < 14 || r.z - b.z > 270; if (mark.hidden) return; const s = stage.spot([r.x, r.y, r.z]), x = clamp(s.x, 22 / W + .01, 1 - 22 / W - .01), y = clamp(s.y, .13, .9); if (n !== null) mark.textContent = String(n); mark.classList.toggle('out', x !== s.x || y !== s.y); mark.style.transform = `translate(${(x * W).toFixed(1)}px, ${(y * H).toFixed(1)}px) translate(-50%, -50%) scale(${clamp(46 / Math.max(s.far, 1) + .55, .62, 1.3).toFixed(2)})`; }
}
