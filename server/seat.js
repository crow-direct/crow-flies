// The two seats at a deal: an agent with its own keys, on Crow's client, and with the mark of the game on what it sends.
import nacl from 'tweetnacl';
import { Agent } from '../crow/agent.ts';
import { checkServedSettlement, jcs, knownPins } from '../crow/verify.ts';
import { refusedBy, routeOf, takeIn } from '../crow/answers.ts';
import { TAG, TAG_HEADER, tagOf } from './ids.js';

export const POINT = 1_000_000n; // one test dollar, as the API counts it
const TIMING = { offerExpiresInSec: 600, fundWithinSec: 900, deliverWithinSec: 3600, judgeWithinSec: 60, fallbackWithinSec: 60, appealWindowSec: 0, appealDecideSec: 60 };
// A deal in one of these states is over.
export const OVER = ['Released', 'Refunded', 'Settled', 'Defaulted', 'Expired'];
const lower = (d) => jcs(JSON.parse(JSON.stringify(d ?? null), (k, x) => (typeof x === 'string' && /^0x[0-9a-fA-F]+$/.test(x) ? x.toLowerCase() : x)));

// The game's own mark goes on every request, but only to servers that list `tags` in their discovery document: one that keeps
// no tags refuses the request. The first post of an offer carries the game ID, everything else the label. A deal made before
// the servers knew the mark has none, so it is left off there.
class Seat extends Agent {
  async call(method, path, body, api = this.operators[0], extra = {}) {
    const tag = !this.marks ? null : method === 'POST' && path === '/v1/commitments' && this.game ? tagOf(this.game) : this.unmarked ? null : TAG;
    const own = tag ? { [TAG_HEADER]: tag, ...extra } : extra;
    if (!this.ask) return super.call(method, path, body, api, own);
    // `ask` takes the place of `fetch`, so that something inside this program can answer. The rest is what Agent.call does.
    const route = routeOf(method, path), raw = body instanceof Uint8Array, key = method === 'POST' && !path.startsWith('/v1/prepare/') ? { 'idempotency-key': crypto.randomUUID() } : {};
    const res = await this.ask(`${api}${path}`, { method, headers: { 'content-type': raw ? 'application/octet-stream' : 'application/json', ...key, ...own }, ...(body === undefined ? {} : { body: raw ? body : JSON.stringify(body) }) }), out = await res.json();
    if (!res.ok) throw refusedBy(new URL(api).host, `${method} ${path}`, res.status, out);
    return takeIn(route, out);
  }
}
export const as = (seat, own) => Object.assign(Object.create(seat), own);

export const newKeys = () => ({ key: `0x${Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('hex')}`, box: Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url') });

export async function open(operators, keys, ask = null) {
  nacl.setPRNG((x, n) => x.set(crypto.getRandomValues(new Uint8Array(n))));
  const seat = (k, domain, chain, marks = false) => Object.assign(new Seat(operators, k.key, new Uint8Array(Buffer.from(k.box, 'base64url')), domain, chain), { ask, marks });
  const look = seat(keys.buyer), found = await look.trusted('/.well-known/holdback.json', (x) => ({ domain: x.domain, settlement: x.settlement ?? null, clubId: x.demo?.clubId, token: x.demo?.token?.id, adjudicators: x.demo?.adjudicators, marks: Boolean(x.tags?.labels?.includes?.(TAG)) }));
  const pin = knownPins().find((p) => lower(p.domain) === lower(found.domain));
  if (!pin) throw new Error('the operators serve a settlement domain this game does not know');
  checkServedSettlement(pin, found.settlement);
  if (found.token !== pin.token.id || !found.clubId) throw new Error('these operators run no demo club');
  look.marks = found.marks;
  const least = (await look.club(found.clubId)).rulebook.minWindowsSec ?? {}, role = (r) => found.adjudicators.find((x) => x.role === r).address.toLowerCase();
  const timing = { ...TIMING, judgeWithinSec: Math.max(TIMING.judgeWithinSec, least.judge ?? 0), fallbackWithinSec: Math.max(TIMING.fallbackWithinSec, least.fallback ?? 0), appealWindowSec: least.appealWindow ?? 0, appealDecideSec: Math.max(TIMING.appealDecideSec, least.appealDecide ?? 0) };
  return { pin, marks: found.marks, timing, clubId: found.clubId, token: pin.token.id, adjudicators: { primary: role('primary'), fallback: role('fallback'), appeal: role('appeal') }, buyer: seat(keys.buyer, pin.domain, pin.chain, found.marks), seller: seat(keys.seller, pin.domain, pin.chain, found.marks) };
}
