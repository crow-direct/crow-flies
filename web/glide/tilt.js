// Steering by tilting the phone: which way it leans now, compared with how it was held at take-off. A shake does a trick.
import { clamp } from './gl.js';
import { store } from '../lib.js';

// Degrees for full steer: to the side like a steering wheel, and the top towards you to climb. Small on purpose, so that the picture on the phone does not turn round.
export const SIDE = 22, NOD = 16;
const RAD = Math.PI / 180, SHAKE = 12, KEY = 'crow-tilt', awake = new Set();

// How far the phone leans to its right and how far its top stands up, seen on the screen as it is held now. Worked out from
// where up is, because the angles of the browser jump when a phone stands upright.
export function leanOf(beta, gamma, turn = 0) {
  const b = beta * RAD, g = gamma * RAD, t = turn * RAD, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b), z = Math.cos(b) * Math.cos(g);
  return [-Math.asin(clamp(x * Math.cos(t) - y * Math.sin(t), -1, 1)) / RAD, Math.atan2(x * Math.sin(t) + y * Math.cos(t), z) / RAD];
}
const apart = (a, b) => ((((a - b + 180) % 360) + 360) % 360) - 180;
// A little shaking of the hand is nothing, and close to the middle it steers more finely.
const curve = (v) => { const a = Math.max(0, Math.abs(v) - .05) / .95; return Math.sign(v) * Math.min(1, a ** 1.2); };

export const wanted = () => store.get(KEY) !== 'off';
export const want = (yes) => store.set(KEY, yes ? 'on' : 'off');

// An iPhone asks its owner first, and only right after a tap. So this is called by the button that starts a flight.
let asked = false;
export async function allow() {
  const ways = [globalThis.DeviceMotionEvent, globalThis.DeviceOrientationEvent].filter((e) => typeof e?.requestPermission === 'function');
  if (asked || !ways.length || !wanted()) return;
  asked = true; try { await Promise.all(ways.map((e) => e.requestPermission())); for (const t of awake) t.listen(); } catch { asked = false; }
}

export class Tilt {
  constructor({ shaken = () => {} } = {}) { Object.assign(this, { shaken, x: 0, y: 0, live: false, waiting: true, now: null, middle: null, turn: 0, at: 0, still: 0, last: -1e9, lock: null }); this.turned = (e) => this.feed(e.beta, e.gamma, globalThis.screen?.orientation?.angle ?? globalThis.orientation ?? 0, performance.now()); this.moved = (e) => { const a = e.acceleration, g = e.accelerationIncludingGravity; this.jolt(typeof a?.x === 'number' ? Math.hypot(a.x, a.y, a.z) : typeof g?.x === 'number' ? Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81) : 0, performance.now()); }; }
  start() { awake.add(this); this.listen(); return this; }
  listen() { this.deaf(); addEventListener('deviceorientation', this.turned); addEventListener('devicemotion', this.moved); }
  deaf() { removeEventListener('deviceorientation', this.turned); removeEventListener('devicemotion', this.moved); }
  stop() { awake.delete(this); this.deaf(); this.shine(false); }

  feed(beta, gamma, turn, at) {
    if (typeof beta !== 'number' || typeof gamma !== 'number' || !wanted()) return; const dt = clamp((at - this.at) / 1000, 0, .2), new_ = leanOf(beta, gamma, turn); this.at = at;
    if (!this.live) { this.live = true; this.shine(true); } if (turn !== this.turn) { this.turn = turn; this.middle = null; } if (!this.middle) { this.middle = [...new_]; this.now = [...new_]; }
    if (at < this.still) return; const k = 1 - Math.exp(-dt / .06), { now, middle } = this;
    // As long as the crow waits, straight ahead is however the phone is held. In flight, whoever leans too far takes the middle along, so that the way back counts at once.
    for (const [i, full] of [[0, SIDE], [1, NOD]]) { now[i] += apart(new_[i], now[i]) * k; let d = apart(now[i], middle[i]); if (this.waiting) middle[i] += d * (1 - Math.exp(-dt / 1.5)); const over = Math.abs(d) - full * 1.15; if (over > 0) middle[i] += Math.sign(d) * over; d = apart(now[i], middle[i]); this[i ? 'y' : 'x'] = curve(d / full); }
  }
  // However the phone is held now is straight ahead from here on.
  centre() { this.middle = null; this.x = this.y = 0; if (this.live) this.shine(true); }
  // A shake must not steer, so for a moment the lean stays as it was.
  jolt(force, at) { if (!this.live || force < SHAKE || at - this.last < 900) return; this.last = at; this.still = at + 260; this.shaken(); }
  // Nobody touches the screen, so it would go dark in the middle of the flight.
  async shine(yes) { try { if (yes && !this.lock) { this.lock = true; const l = await navigator.wakeLock.request('screen'); this.lock = l; l.addEventListener('release', () => { this.lock = null; }); if (!awake.has(this)) l.release(); } else if (!yes && this.lock?.release) this.lock.release(); } catch { this.lock = null; } }
}
