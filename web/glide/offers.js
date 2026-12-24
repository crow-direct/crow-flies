// The rules of the downhill game, without any picture: what is offered at each fork, what it pays, and what flying costs.
import { dice } from './gl.js';

// How long the ways take to part, and how long one stretch is. In metres.
export const PART = 144, STEP = 72;

// All prices are in coins. A coin is ten cents of test money, so that one hold of 500 covers even the best flight.
export const COIN = .1, START = 40, MOST = 6, LEAST = 2;
// `t` is the time in the air, in seconds, and `n` the number of the fork. After every 36 seconds the sky changes, and a second of flying costs one more. A hit costs as much as five seconds.
// The cost goes by the clock, and the pay by the jobs you take. So a long job has a price of its own: it pays more now, and two short ones in the same time bring you sooner to the jobs that pay better.
export const SKY = 36, costAt = (t) => 1 + Math.floor(Math.max(0, t) / SKY), bumpAt = (t) => 5 * costAt(t);
// Every no makes the next two offers better, up to a limit. A yes puts that back to nothing.
const RAISE = .35, TOP = 2;
export const speedAt = (n) => 30 + Math.min(9, n * .55), sizeAt = (n) => Math.max(3.2, 8.4 - n * .34);
export const lengthOf = (stops) => PART + STEP * Math.max(1, stops), secsOf = (stops, n) => lengthOf(stops) / speedAt(n);
// What a second of flying pays on average. It rises with the jobs you take, but slower than the cost, and in the end the cost overtakes it: every flight ends.
// A no does not raise it. Offers are made three forks ahead, so the level of fork `n` counts the jobs taken up to three forks before it.
export const levelOf = (n, jobs) => Math.min(n, jobs + 3);
export const rateAt = (level) => { const k = Math.floor(Math.max(0, level - 1) / 3); return 1.72 + .48 * k - .023 * k * k; };

const between = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
function offer(n, rnd, stops, luck, level) {
  const things = n < 4 ? 0 : Math.min(stops - 1, Math.floor(rnd() * (1 + Math.min(3, n / 5)))), hard = (1 + .11 * things) * (1 + .05 * stops);
  return { stops, things, size: sizeAt(n), pay: Math.max(3, Math.round(secsOf(stops, n) * rateAt(level) * luck * hard)) };
}
// A job is a message: the first stop picks it up, the last one drops it off, and a longer job has rings in between.
// Two offers at every fork, one short and one long. The long one always pays more. Sometimes it is also the quicker money, and sometimes the short one is.
// So no offer is better in every way, and the price alone never settles it.
export function pairAt(n, rnd, level = n) {
  const few = n === 1 || rnd() < .7 ? LEAST : LEAST + 1, many = n === 1 ? LEAST + 1 : between(rnd, few + 1 + (rnd() < .8), Math.min(MOST, 4 + Math.ceil(n / 3))), per = (o) => o.pay / secsOf(o.stops, n), luck = () => (n === 1 ? .88 + rnd() * .24 : .5 + rnd() * 1.15);
  let short, long, i = 0; do { short = offer(n, rnd, few, luck(), level); long = offer(n, rnd, many, luck(), level); } while (i++ < 40 && (long.pay < short.pay * 1.25 || per(long) > per(short) * (1.5 + .15 * long.things) || per(long) < per(short) * .9));
  return rnd() < .5 ? [long, short] : [short, long];
}
// What an offer pays after so many times no in a row, and by how many parts in a hundred that is more. The price on a sign is the price that is paid.
export const priceOf = (o, noes = 0) => Math.round(o.pay * (1 + RAISE * Math.min(TOP, noes))), raiseAt = (noes) => Math.round(100 * RAISE * Math.min(TOP, noes));

// The two offers of a fork. Whoever knows the seed of a flight and what was taken knows them all, so that both sides can add up the flight again afterwards.
export const forkAt = (seed, n, level = n) => pairAt(n, dice(`${seed}-offer-${n}`), level).map((o, i) => ({ ...o, side: i ? 1 : -1 }));
// Small things on the way: nuts, a trick through a stop, a close pass, a trick done together with another crow. Each is worth what half a second of flying costs at that time; `until` is the time at the end of the way. All of them together never pay for the way they lie on, or a good flier would never have to land.
export const smallAt = (t) => Math.max(1, Math.round(costAt(t) / 2)), nutsOn = (stops) => (stops ? Math.ceil(stops / 2) : 3), extraMost = (rows) => rows.reduce((sum, { until, stops = 0, things = 0 }) => sum + smallAt(until) * (nutsOn(stops) + stops + things + 1), 0);

// The purse of one flight. Everything that happens to it goes through here, so that a tool can play it without flying.
export class Purse {
  constructor() { Object.assign(this, { money: START, earned: 0, n: 0, noes: 0, t: 0, paid: 0, missed: 0, refused: 0, hits: 0, nuts: 0, tricks: 0 }); }
  get cost() { return costAt(this.t); }
  fly(dt) { this.t += dt; this.money = Math.max(0, this.money - dt * this.cost); return this.money > 0; }
  take(o) { this.n++; if (!o) { this.noes++; this.refused++; return 0; } const p = priceOf(o, this.noes); this.noes = 0; return p; }
  pay(p) { this.money += p; this.earned += p; this.paid++; }
  extra(kind) { const p = smallAt(this.t); this.money += p; this.earned += p; this[kind]++; return p; }
  miss() { this.missed++; }
  bump() { this.hits++; this.money = Math.max(0, this.money - bumpAt(this.t)); }
}
