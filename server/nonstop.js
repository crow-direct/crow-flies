// One Crow deal for one flight: how two agents trade many small offers under one hold, and settle once.
//
// Two agents. The city hires crows and pays. A crow flies, and every few seconds it is offered another small job: so many
// stops, at such a price. (Crow with a capital letter is the service the deal runs on. The crow is the bird.)
//
// A deal of its own for every job cannot work. A deal needs two or three transactions and more than half a minute, and a new
// offer comes every ten seconds. So the two make one deal for the whole flight:
//
//   1. Open.    At take-off the crow offers one deal, and the city puts the most a flight can earn on hold.
//   2. Trade.   Every offer that is taken becomes one line, and both agents sign it. No request, no transaction, no waiting.
//   3. Settle.  At landing both sign one split: what the crow earned goes to the crow, the rest goes back to the city.
//
// However many offers there were, that is six posts to Crow's API and two transactions. The money stays on hold until both have
// signed how to share it, or until the deadline passes. Crow never sees the lines. Whether they are right is for the two agents
// to check, and they do.
//
// Nothing here leaves this program unless a person sets FLIGHTS_ON_CROW to "on": the API that answers is the stand-in from
// `standin.js`. `docs/one-deal.md` has the numbers, and says what happens if one side will not sign at the end.
import nacl from 'tweetnacl';
import { hashTypedData, recoverTypedDataAddress } from 'viem';
import { commitmentIdOf } from '../crow/verify.ts';
import { as, newKeys, open, OVER, POINT } from './seat.js';
import { isGameId, newGameId, tagOf, token } from './ids.js';
import { Pace } from './pace.js';
import { STAND_IN, standIn } from './standin.js';
import { COIN, extraMost, forkAt, levelOf, priceOf } from '../web/glide/offers.js';

// Prices are in coins, ten to the test dollar. The API counts in base units, a million to the dollar.
export const HOLD = 5000;
const UNITS = BigInt(Math.round(COIN * Number(POINT))), units = (coins) => String(BigInt(coins) * UNITS), coins = (n) => Number(BigInt(n) / UNITS);
// The judge asks a fee on top of the price. A signed split gives it back. The city never agrees to more than this.
const MOST_FEE = 10n * POINT;

/* 1. Open: one offer from the crow, one hold from the city. */

export async function offer(w, flight, pen) {
  // The first post carries the flight's ID as a public tag, so that a deal of the game can be told from any other.
  const crow = as(w.seller, { game: flight.id }), city = w.buyer;
  const { id, terms, state } = await crow.offer({
    disclosure: 'public', template: 'checks-only', clubId: w.clubId, adjudicators: w.adjudicators, timing: w.timing,
    seller: crow.address, buyer: { address: city.address, encryptionPublicKey: city.encryptionPublicKey },
    price: { token: w.token, amount: units(HOLD) },
    deliverable: { kind: 'dataset', format: 'application/json', description: `GAME DEAL ${flight.id}, not a commercial deal. One simulated flight with many small jobs, paid at landing by one split that both sides sign. Test tokens.` },
    checks: onlyWithTheCity(flight.id, pen),
  });
  if (w.marks && state.tag !== tagOf(flight.id)) throw new Error('the servers did not mark this deal as a game deal, so it is never funded');
  flight.deal = { id, terms, city: city.address, crow: crow.address };
  return state;
}

// Every deal names the file that would earn the whole price. Here that is a note which only the city can sign: "the crow earned
// all of it". So the crow cannot take the hold alone. If the two never sign a split, nothing is delivered, and after the
// deadline, an hour from take-off, the whole hold goes back to the city. That is the risk the crow takes, for one flight at most.
function onlyWithTheCity(id, pen) {
  return [
    { id: 'note', type: 'json_schema', required: true, schema: { type: 'object', required: ['says', 'key', 'signature'], properties: { says: { const: `${id}: the crow earned the whole hold` } } } },
    { id: 'signed', type: 'signature_valid', required: true, alg: 'ed25519', publicKey: { pointer: '/key', format: 'spki-base64', spkiSha256: pen }, message: { pointer: '/says', encoding: 'utf8' }, signature: { pointer: '/signature', encoding: 'base64', format: 'raw' } },
  ];
}

// The city signs for the hold. The client builds the message itself from the terms, and signs nothing if the server's draft
// says anything else.
export function fund(w, { deal }) {
  if (commitmentIdOf(deal.terms) !== deal.id) throw new Error('these are not the terms that were offered');
  return w.buyer.agreeAndFund(deal.terms, BigInt(units(HOLD)) + MOST_FEE);
}

/* 2. Trade: one line for every offer that is taken, signed by both, off chain. */

// The lines have a signing domain of their own. A signature made here can never be taken for a message to Crow.
const BOOK = { name: 'Crow game flight', version: '1' };
const LINE = { Line: [
  { name: 'deal', type: 'bytes32' }, { name: 'what', type: 'string' }, { name: 'offer', type: 'uint32' }, { name: 'stops', type: 'uint8' }, { name: 'price', type: 'uint256' }, { name: 'delivered', type: 'bool' },
  { name: 'total', type: 'uint256' }, { name: 'before', type: 'bytes32' },
] };
const typed = (l) => ({ domain: BOOK, types: LINE, primaryType: 'Line', message: { deal: l.deal, what: l.what, offer: l.offer, stops: l.stops, price: BigInt(units(l.price)), delivered: l.delivered, total: BigInt(units(l.total)), before: l.before } });

// Each line carries the total so far and the hash of the line before it. So the last line that both signed says all that is
// owed, and nobody can leave one out later. An agent looks at the other's signature before it goes on with the next job.
export async function write({ buyer: city, seller: crow }, deal, lines, entry) {
  const last = lines.at(-1), line = { deal: deal.id, ...entry, total: (last?.total ?? 0) + (entry.delivered ? entry.price : 0), before: last?.hash ?? deal.id }, message = typed(line);
  const signed = { city: await city.account.signTypedData(message), crow: await crow.account.signTypedData(message) };
  for (const [who, signature] of [[city, signed.city], [crow, signed.crow]]) if ((await recoverTypedDataAddress({ ...message, signature })).toLowerCase() !== who.address) throw new Error('a line is not signed by both');
  lines.push({ ...line, hash: hashTypedData(message), signed });
}

/* 3. Settle: one split, signed by both. */

export async function settle({ buyer: city, seller: crow, token: money }, { deal, lines }) {
  // The hold is the most the city can pay. What a flight earns beyond it is not covered.
  const last = lines.at(-1), earned = Math.min(HOLD, last.total);
  const payouts = [[crow, earned], [city, HOLD - earned]].filter(([, n]) => n > 0).map(([to, n]) => ({ to: to.address, amount: { token: money, amount: units(n) } }));
  // A split needs a number that is used once. We take the hash of the last line, so that both signatures under the split also
  // stand under the whole list, and no extra call is needed for that. Crow does not ask for this. It is a habit of this game.
  const nonce = last.hash, split = { kind: 'settlement', terms: deal.terms, payouts, releaseKey: false, deliveryHash: null, nonce };
  const draft = await city.call('POST', '/v1/prepare/settlement', { commitmentId: deal.id, nonce, payouts, releaseKey: false });
  const byCity = await city.sign(draft, split), byCrow = await crow.sign(draft, split);
  return city.call('POST', byCity.path, { ...byCity.body, sellerSignature: byCrow.body.sellerSignature });
}

/* All three in order. The API says how far the deal is, and this code never guesses. So a visit that was cut off half way can
   simply come again, and on a real chain, where a step takes a block, it comes back every few seconds until the step is done. */

const AGAIN = 120_000;
export async function advance(w, flight, pen) {
  const saw = (answer) => { if (answer.escrowState !== flight.state) (flight.states ??= []).push({ state: (flight.state = answer.escrowState), at: new Date().toISOString() }); if (answer.settled) flight.paid = answer.settled.payouts; };
  // A step that was sent is not sent again for two minutes: the chain needs a moment, and a second one would only be refused.
  const send = async (name, step) => { if (Date.now() - (flight.sent?.[name] ?? 0) < AGAIN) return; const answer = await step(w, flight); flight.sent = { ...flight.sent, [name]: Date.now() }; saw(answer); };
  if (!flight.deal) saw(await offer(w, flight, pen));
  saw(await w.buyer.call('GET', `/v1/commitments/${flight.deal.id}`));
  if (flight.state === 'AcceptedByAdjudicator') await send('fund', fund);
  if (flight.state !== 'Held' || !flight.landed) return;
  // In this game the page tells how the flight went only at landing, so the lines are written then, all at once. Two agents that
  // talk to each other write each line when it happens. Nothing else changes.
  if (!flight.lines) { const lines = []; for (const entry of flight.entries) await write(w, flight.deal, lines, entry); flight.lines = lines; delete flight.entries; }
  await send('settle', settle);
}

/* What a flight can have earned. The page sends numbers, and the server flies the rules again from the seed it chose itself. */

export class Say extends Error { constructor(status, message) { super(message); this.status = status; } }
const no = (status, message) => { throw new Say(status, message); };
const MOST_ROWS = 200, whole = (x) => Number.isSafeInteger(x) && x >= 0;

// `log` is one row for each fork, [fork, side, price, delivered, second], with zeros for a no, and at the end ['extra', nuts, tricks].
export function addUp(seed, log, secs = Infinity) {
  if (!Array.isArray(log) || !log.length || log.length > MOST_ROWS) no(400, `A flight is a list of 1 to ${MOST_ROWS} rows.`);
  const rows = log.slice(0, -1), end = log.at(-1), jobs = [], flown = [], taken = [0]; let noes = 0, clock = 0;
  if (!Array.isArray(end) || end.length !== 3 || end[0] !== 'extra' || !whole(end[1]) || !whole(end[2])) no(400, 'The last row must be ["extra", nuts, tricks].');
  rows.forEach((row, i) => {
    if (!Array.isArray(row) || row.length !== 5 || !row.every(Number.isSafeInteger)) no(400, `Row ${i + 1} is not five whole numbers.`);
    const [n, side, pay, ok, at] = row;
    if (n !== i + 1) no(400, `Row ${i + 1} is about fork ${n}. The forks must come in order.`);
    if (at < clock || at > secs) no(400, `Fork ${n} has a time that cannot be.`);
    clock = at; taken.push(taken[i] + (side ? 1 : 0));
    if (side === 0 && pay === 0 && ok === 0) { noes++; flown.push({ at }); return; }
    const o = forkAt(seed, n, levelOf(n, taken[Math.max(0, n - 3)])).find((x) => x.side === side);
    if (!o || (ok !== 0 && ok !== 1)) no(400, `Row ${n} is not an answer to fork ${n}.`);
    if (pay !== priceOf(o, noes)) no(400, `Nobody offered ${pay} at fork ${n}.`);
    noes = 0; flown.push({ at, stops: o.stops, things: o.things }); jobs.push({ what: 'offer', offer: n, stops: o.stops, price: pay, delivered: ok === 1, at });
  });
  // A nut found on the way is worth more the later it is, so each way counts up to the next fork, and the last one for a minute at most.
  const extra = end[1] + end[2]; flown.forEach((f, i) => { f.until = i + 1 < flown.length ? flown[i + 1].at + 1 : Math.min(secs, f.at + 60); });
  if (extra > extraMost(flown)) no(400, 'So many nuts and tricks were not there.');
  // What was found on the way is the last line. It is always there, so that every flight has a line to settle on.
  return { entries: [...jobs, { what: 'extra', offer: 0, stops: 0, price: extra, delivered: true, at: clock }], refused: flown.length - jobs.length, extra: { nuts: end[1], tricks: end[2] } };
}

/* The flights, kept in one object of the Worker with a small database and a clock. */

const MINUTE = 60_000, DAY = 86_400_000;
export const LIMITS = { startsAMinute: 30, flightsKept: 2000, leftAfterMin: 55, lookAgainSec: 8, tries: 5, onCrowADay: 10 };
// One grant is enough for about two thousand flights. The faucet also lets an address into the test club for thirty days.
const GRANT = 1_000_000n * POINT, MEMBER_DAYS = 25;
const money = (n) => ({ coins: n, dollars: Math.round(n * COIN * 100) / 100 }), size = (text) => new TextEncoder().encode(text ?? '').length;

export class Flights {
  // `net` is what a flight on the real test network goes through. The tests put something else there.
  constructor(storage, env, net = (...a) => fetch(...a)) {
    Object.assign(this, { storage, env, net, sql: storage.sql, pace: new Pace(LIMITS.startsAMinute), busy: new Map() });
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS flights (id TEXT PRIMARY KEY, made INTEGER NOT NULL, due INTEGER NOT NULL, open INTEGER NOT NULL, live INTEGER NOT NULL, flight TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS flights_due ON flights (due);
      CREATE INDEX IF NOT EXISTS flights_made ON flights (open, made);
      CREATE TABLE IF NOT EXISTS standin (k TEXT PRIMARY KEY, v TEXT NOT NULL, flight TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS standin_flight ON standin (flight);
      CREATE TABLE IF NOT EXISTS agents (net TEXT PRIMARY KEY, v TEXT NOT NULL);`);
  }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }

  async call(what, body, place = 'local') {
    try { return { status: 200, body: await { start: this.start, land: this.land, look: this.look }[what].call(this, body, place) }; } catch (e) {
      if (e instanceof Say) return { status: e.status, body: { error: e.message } };
      console.error('flight', what, e?.stack ?? String(e));
      return { status: 500, body: { error: 'Something broke on our side. Try again.' } };
    }
  }

  // Take-off. The answer goes out at once, and the clock opens the deal right after it.
  async start(_, place) {
    if (!this.pace.ok(place)) no(429, 'Too many flights in one minute. Wait a minute, then go on.');
    const made = Date.now(), today = Math.floor(made / DAY) * DAY, live = this.env.FLIGHTS_ON_CROW === 'on' && this.all('SELECT COUNT(*) AS n FROM flights WHERE live = 1 AND made >= ?', today)[0].n < LIMITS.onCrowADay;
    const flight = { id: newGameId(), seed: token().slice(0, 16), made, live, due: made, open: true, requests: [] };
    this.keep(flight);
    for (const { id } of this.all('SELECT id FROM flights WHERE open = 0 ORDER BY made DESC LIMIT 100 OFFSET ?', LIMITS.flightsKept)) this.forget(id);
    await this.wake();
    return { id: flight.id, seed: flight.seed, hold: money(HOLD) };
  }

  // Landing. The same list again gets the same record again. Another list for a flight that has landed is refused.
  land({ id, log } = {}) {
    return this.alone(id, async () => {
      const flight = this.find(id);
      if (flight.landed && !flight.log) no(410, 'This flight never came back, so its hold went back to the city.');
      if (flight.landed && JSON.stringify(flight.log) !== JSON.stringify(log)) no(409, 'This flight has landed already.');
      if (!flight.landed) { Object.assign(flight, addUp(flight.seed, log, (Date.now() - flight.made) / 1000 + 5), { log, landed: Date.now(), tries: 0 }); this.keep(flight); }
      if (flight.open) await this.visit(flight);
      await this.wake();
      return this.record(flight);
    });
  }

  look(id) { return this.record(this.find(id)); }

  // The clock: open a deal, look again at one that waits for the chain, close one whose player left, and forget the old ones.
  async alarm() {
    await Promise.all(this.all('SELECT id FROM flights WHERE due <= ? ORDER BY due LIMIT 20', Date.now()).map(({ id }) => this.alone(id, async () => {
      const [row] = this.all('SELECT flight FROM flights WHERE id = ? AND due <= ?', id, Date.now());
      if (!row) return;
      const flight = JSON.parse(row.flight);
      if (!flight.open) return this.forget(id);
      // Whoever left without landing earned nothing. Both sign everything back, before the deal runs out by itself.
      if (!flight.landed && Date.now() - flight.made >= LIMITS.leftAfterMin * MINUTE) Object.assign(flight, { landed: Date.now(), entries: [{ what: 'extra', offer: 0, stops: 0, price: 0, delivered: true, at: 0 }], refused: 0 });
      await this.visit(flight);
    })));
    await this.wake();
  }

  // One visit to the deal: go as far as it goes now, and say when to come back.
  async visit(flight) {
    const at = Date.now();
    try {
      await this.go(flight);
      flight.open = !OVER.includes(flight.state); flight.tries = 0; delete flight.trouble;
      flight.due = !flight.open ? flight.made + DAY : flight.state === 'Held' && !flight.landed ? flight.made + LIMITS.leftAfterMin * MINUTE : at + LIMITS.lookAgainSec * 1000;
    } catch (e) {
      // The player flies on whatever happens here. After five tries the deal is left to its own deadline, which gives the money back.
      flight.tries = (flight.tries ?? 0) + 1; flight.trouble = String(e.message).slice(0, 200); flight.open = flight.tries < LIMITS.tries;
      flight.due = flight.open ? at + LIMITS.lookAgainSec * 1000 * flight.tries : flight.made + DAY;
      console.error('flight', flight.id, flight.trouble);
    }
    this.keep(flight);
  }
  async go(flight) {
    // The two agents keep their keys from flight to flight. One program holds both sides here, which is only good for a game.
    const net = flight.live ? 'crow' : 'standin', { keys, pen } = this.agents(net) ?? this.agents(net, { keys: { buyer: newKeys(), seller: newKeys() }, pen: newKeys().key.slice(2), left: '0', since: 0 });
    const answer = flight.live ? this.net : standIn(this.shelf(flight.id)), w = await open(flight.live ? this.env.OPERATORS.split(',') : STAND_IN, keys, this.noted(answer, flight));
    if (!flight.deal) await this.fill(net, w);
    await advance(w, flight, await printOf(pen));
  }
  agents(net, now) { if (now) this.sql.exec('INSERT INTO agents VALUES (?, ?) ON CONFLICT (net) DO UPDATE SET v = excluded.v', net, JSON.stringify(now)); const [row] = this.all('SELECT v FROM agents WHERE net = ?', net); return row && JSON.parse(row.v); }
  // Test money for the next hold. The count only goes down, so it runs out a little early and never too late.
  async fill(net, w) {
    const a = this.agents(net), need = BigInt(units(HOLD)) + MOST_FEE, short = BigInt(a.left) < need || Date.now() - a.since > MEMBER_DAYS * DAY;
    this.agents(net, { ...a, left: String((short ? GRANT : BigInt(a.left)) - need), since: short ? Date.now() : a.since });
    if (!short) return;
    try { for (const who of [w.buyer, w.seller]) await who.call('POST', '/v1/faucet', { address: who.address, amount: String(GRANT) }); } catch (e) { this.agents(net, { ...this.agents(net), left: '0' }); throw e; }
  }
  // Every request goes into the record of its flight: where to, what, and how big. So anyone can count them. And before
  // anything is sent, all that is known so far is written down. If this program stops half way, no signed line is lost.
  noted(answer, flight) {
    return async (url, init) => {
      if (init.method === 'POST') this.keep(flight);
      const { host, pathname } = new URL(url), res = await answer(url, init), text = await res.text();
      flight.requests.push({ to: host, method: init.method, path: pathname, sent: size(init.body), got: size(text), status: res.status });
      return new Response(text, { status: res.status });
    };
  }

  record(f) {
    const posts = f.requests.filter((r) => r.method === 'POST').length, paid = (who) => money(coins((f.paid ?? []).filter((p) => p.to.toLowerCase() === f.deal[who]).reduce((n, p) => n + BigInt(p.amount.amount), 0n))), earned = f.lines?.at(-1).total;
    return {
      id: f.id, what: `One Crow deal for one flight of the game. ${f.live ? 'It ran on the test network, with test money.' : 'It ran against a stand-in for Crow\u2019s API inside the game. No network, no real money.'}`,
      live: Boolean(f.live), state: f.state ?? null, landed: Boolean(f.landed), hold: money(HOLD), earned: earned === undefined ? null : money(earned), split: f.paid ? { crow: paid('crow'), city: paid('city') } : null,
      lines: (f.lines ?? []).map(({ deal, price, total, ...l }) => ({ ...l, price: money(price), total: money(total) })), refused: f.refused ?? 0, extra: f.extra ?? { nuts: 0, tricks: 0 },
      deal: f.deal ? { id: f.deal.id, tag: tagOf(f.id), city: f.deal.city, crow: f.deal.crow, deadline: f.deal.terms.timing.deliverBy, states: f.states } : null,
      calls: { posts, gets: f.requests.length - posts, sent: f.requests.reduce((n, r) => n + r.sent, 0), got: f.requests.reduce((n, r) => n + r.got, 0) }, requests: f.requests,
      ...(f.trouble ? { trouble: f.trouble } : {}), seed: f.seed,
    };
  }

  /* Storage. */
  find(id) { const [row] = isGameId(id) ? this.all('SELECT flight FROM flights WHERE id = ?', id) : []; return row ? JSON.parse(row.flight) : no(404, 'There is no such flight. Flights are kept for a day.'); }
  keep(f) { this.sql.exec('INSERT INTO flights VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET due = excluded.due, open = excluded.open, flight = excluded.flight', f.id, f.made, f.due, f.open ? 1 : 0, f.live ? 1 : 0, JSON.stringify(f)); }
  forget(id) { this.sql.exec('DELETE FROM flights WHERE id = ?', id); this.sql.exec('DELETE FROM standin WHERE flight = ?', id); }
  // What the stand-in remembers. Balances stay, and everything else goes with its flight.
  shelf(flight) { return { get: (k) => { const [row] = this.all('SELECT v FROM standin WHERE k = ?', k); return row && JSON.parse(row.v); }, set: (k, v) => { this.sql.exec('INSERT INTO standin VALUES (?, ?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', k, JSON.stringify(v), k.startsWith('cash ') ? '' : flight); } }; }
  async wake() { const [{ due }] = this.all('SELECT MIN(due) AS due FROM flights'); if (due !== null) await this.storage.setAlarm(Math.max(Date.now(), due)); }
  // One thing at a time for each flight, and no flight waits for another.
  alone(id, work) { const next = (this.busy.get(id) ?? Promise.resolve()).then(work, work), done = next.then(() => {}, () => {}).then(() => { if (this.busy.get(id) === done) this.busy.delete(id); }); this.busy.set(id, done); return next; }
}

// The fingerprint of the key the city signs notes with, as a deal pins it.
async function printOf(pen) {
  const { publicKey } = nacl.sign.keyPair.fromSeed(new Uint8Array(Buffer.from(pen, 'hex'))), spki = Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), publicKey]);
  return `sha256:${Buffer.from(await crypto.subtle.digest('SHA-256', spki)).toString('hex')}`;
}
