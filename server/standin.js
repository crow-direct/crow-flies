// Crow's API in small, inside this program: no network, no chain, no gas, and no key that is worth anything.
//
// It answers the calls that one deal with a signed split needs, in the shapes Crow uses, and Crow's own client talks to it
// unchanged. It is strict where an example has to be: it refuses a wrong signature, a step out of order, a late step, money
// that is not there, and a split that does not add up to the price.
//
// It is not Crow. It takes no delivery, knows no judge and no private deal, sets no limits and signs no receipts. For all of
// that, clone Crow's repository, start `pnpm sim` there and give the client those two addresses.
import { recoverTypedDataAddress } from 'viem';
import { commitmentIdOf, CREATED_AT_BAND, digestOfFile, jcs, jcsHash, publicOfferTerms, SIMCHAIN_DOMAIN, typedDataFile, typedOf } from '../crow/verify.ts';
import { TAG } from './ids.js';

// Two operators, because the client asks two and compares. Names under .test exist on no network.
export const STAND_IN = ['https://op-1.standin.test', 'https://op-2.standin.test'];

const CLUB = 'sim-club', TOKEN = 'tUSD', FEE = 1_000_000n, MOST_GRANT = 1_000_000_000_000n, USUAL_GRANT = 1_000_000_000n;
const usd = (units) => ({ token: TOKEN, amount: String(units) });
const iso = (ms) => new Date(Math.floor(ms / 1000) * 1000).toISOString().replace('.000Z', 'Z');
const past = (time) => Date.now() > Date.parse(time);

const JUDGES = { primary: `0x${'a'.repeat(40)}`, fallback: `0x${'b'.repeat(40)}`, appeal: `0x${'c'.repeat(40)}` };
const policy = { id: 'standin-judge/p1', panelSize: 3, appealPanelSize: 5, minFamilies: 2 };
const judge = { encryptionPublicKey: 'A'.repeat(43), policy, policyHash: jcsHash(policy), registry: { hash: jcsHash({ standIn: true }), uri: 'https://standin.test/registry.json' }, fee: { min: usd(FEE) }, status: 'active' };
const rulebook = { version: '1.0', open: true, minWindowsSec: { judge: 120, fallback: 120, appealWindow: 0, appealDecide: 300 }, mutualSettlement: { allowed: true, adjudicatorFeeShareAfterDeliveryBps: 0, payoutsTo: 'parties' } };
const rulebookHash = jcsHash(rulebook);

// A refusal, in the form Crow gives it.
class No extends Error {
  constructor(status, type, detail, more = {}) { super(detail); this.status = status; this.body = { type, title: type, status, detail, instance: 'urn:standin:request', ...more }; }
}
const wrong = (field, detail) => new No(400, 'invalid_terms', detail, { field });

// One thing to sign: the whole message, not only its hash, so that the signer can read it and build it again.
const slot = (name, signer, type, message) => { const typedData = typedDataFile(typedOf(type, message, SIMCHAIN_DOMAIN)); return { slot: name, signer, typedData, digest: digestOfFile(typedData) }; };
async function signed(type, message, signature, by) {
  const who = await recoverTypedDataAddress({ ...typedOf(type, message, SIMCHAIN_DOMAIN), signature }).catch(() => '');
  if (who.toLowerCase() !== by.toLowerCase()) throw new No(400, 'invalid_signature', `the ${type} is not signed by ${by}`);
}

// `store` is anything with `get` and `set` that answer at once: a Map will do. Gives back a function that takes the place of
// `fetch`. `tags: false` makes it a server that keeps no tags and refuses the header, as some of Crow's do.
export function standIn(store, { tags = true } = {}) {
  /* The money. Everybody has one balance, and what is on hold is in nobody's. */
  const cash = (who) => BigInt(store.get(`cash ${who}`) ?? 0), pay = (who, units) => store.set(`cash ${who}`, String(cash(who) + BigInt(units)));

  /* The deals. */
  const save = (d, state) => { d.state = state; d.seq++; d.at = iso(Date.now()); store.set(`deal ${d.id}`, d); return d; };
  const total = (d) => BigInt(d.terms.price.amount) + BigInt(d.terms.adjudication.fee.amount);
  function dealOf(id) {
    const d = store.get(`deal ${String(id).toLowerCase()}`);
    if (!d) throw new No(404, 'not_found', 'no such commitment');
    // Time alone ends a deal in two ways: nobody funded it, or nothing came by the deadline. Then the buyer has everything back.
    if (d.state === 'AcceptedByAdjudicator' && past(d.terms.timing.fundBy)) return save(d, 'Expired');
    if (d.state === 'Held' && past(d.terms.timing.deliverBy)) { pay(d.terms.buyerPaymentAddress, total(d)); return save(d, 'Refunded'); }
    return d;
  }
  const needs = (d, state) => { if (d.state !== state) throw new No(409, 'invalid_state', `the deal is ${d.state}, and this takes one that is ${state}`, { state: d.state, needs: [state] }); return d; };
  const view = (d) => ({
    commitmentId: d.id, escrowState: d.state, appealState: 'none', attempt: d.state === 'Settled' ? 1 : 0,
    ...(d.state === 'Held' ? { hold: { amount: usd(total(d)), railRef: `sim:escrow:${d.id}` } } : {}),
    deadlines: Object.fromEntries(['offerExpiresAt', 'fundBy', 'deliverBy', 'judgeBy', 'fallbackBy'].map((k) => [k, d.terms.timing[k]])),
    ...Object.fromEntries(['settledAt', 'finalAt'].map((k) => [k, ['Settled', 'Refunded'].includes(d.state) ? d.at : null])), lastEventSeq: d.seq, updatedAt: d.at,
    ...(d.payouts ? { settled: { payouts: d.payouts, keyReleased: false } } : {}), ...(d.tag ? { tag: d.tag } : {}),
  });

  /* The messages of a deal. `prepare` writes them down, and the write that follows must bring back the same ones, signed. */
  const agreement = ({ id, terms: t }, agreeNonce, fundingNonce) => ({
    agree: { type: 'Agree', commitmentId: id, buyer: t.buyer, expiresAt: t.timing.offerExpiresAt, nonce: agreeNonce },
    fund: { type: 'FundingAuthorization', scheme: 'erc3009', commitmentId: id, from: t.buyerPaymentAddress, value: String(total({ terms: t })), token: TOKEN, validAfter: t.createdAt, validBefore: t.timing.fundBy, expiresAt: t.timing.fundBy, nonce: fundingNonce },
  });
  // A split can also be asked for as the seller's share, in hundredths of a percent.
  function shares({ terms: t }, bps) {
    if (!Number.isInteger(bps) || bps < 0 || bps > 10_000) throw wrong('toSellerBps', 'a share is a whole number from 0 to 10000');
    const all = BigInt(t.price.amount), seller = (all * BigInt(bps)) / 10_000n;
    return [[t.sellerPayoutAddress, seller], [t.buyerPaymentAddress, all - seller]].filter(([, n]) => n > 0n).map(([to, n]) => ({ to, amount: { token: TOKEN, amount: String(n) } }));
  }
  function sound({ terms: t }, payouts) {
    const amounts = Array.isArray(payouts) ? payouts.map((p) => (/^[1-9][0-9]{0,30}$/.test(p?.amount?.amount) && p.amount.token === TOKEN ? BigInt(p.amount.amount) : 0n)) : [];
    if (!amounts.length || amounts.some((a) => a === 0n) || amounts.reduce((a, b) => a + b, 0n) !== BigInt(t.price.amount)) throw wrong('payouts', 'payouts must be positive and sum to the price');
    if (payouts.some((p) => ![t.buyerPaymentAddress, t.sellerPayoutAddress].includes(String(p.to).toLowerCase()))) throw wrong('payouts', 'a payout goes to the buyer or to the seller and to nobody else');
    return payouts;
  }

  const reads = (path, api) => {
    if (path === '/.well-known/holdback.json') return {
      operatorId: api === STAND_IN[0] ? 'op-1' : 'op-2', settlement: { kind: 'sim' }, domain: SIMCHAIN_DOMAIN, apiVersion: 'v1', schemaVersion: '0.28', settlementTime: iso(Date.now()), ...(tags ? { tags: { header: 'Holdback-Tag', labels: [TAG] } } : {}),
      demo: { clubId: CLUB, token: { id: TOKEN, decimals: 6 }, adjudicators: Object.entries(JUDGES).map(([role, address]) => ({ role, address, name: `Stand-in ${role}` })) },
    };
    if (path === `/v1/clubs/${CLUB}`) return { id: CLUB, rulebook, rulebookHash };
    const at = path.split('/').at(-1);
    if (path.startsWith('/v1/adjudicators/') && Object.values(JUDGES).includes(at)) return { address: at, ...judge };
    if (path === `/v1/commitments/${at}`) return view(dealOf(at));
    throw new No(404, 'not_found', path);
  };

  const prepares = {
    offer(b) {
      const terms = publicOfferTerms(b, judge, rulebookHash, iso(Date.now()), b.nonce), id = commitmentIdOf(terms);
      return { kind: 'offer', commitmentId: id, sign: [slot('signatures.seller', terms.seller, 'CommitmentTerms', terms)], submit: { method: 'POST', path: '/v1/commitments', body: { ...terms, id, signatures: { seller: null } } }, check: [], defaults: { createdAt: terms.createdAt } };
    },
    'agree-and-fund'(b) {
      const d = needs(dealOf(b.commitmentId), 'AcceptedByAdjudicator'), { agree, fund } = agreement(d, b.agreeNonce, b.fundingNonce);
      return { kind: 'agree-and-fund', commitmentId: d.id, sign: [slot('signature', agree.buyer, 'Agree', agree), slot('fund.signature', fund.from, 'FundingAuthorization', fund)], submit: { method: 'POST', path: `/v1/commitments/${d.id}/agree`, body: { ...agree, signature: null, fund: { ...fund, signature: null } } }, check: [], defaults: {} };
    },
    settlement(b) {
      const d = needs(dealOf(b.commitmentId), 'Held'), split = { type: 'MutualSettlement', commitmentId: d.id, deliveryHash: null, payouts: sound(d, b.payouts ?? shares(d, b.toSellerBps)), releaseKey: false, expiresAt: iso(Date.now() + 3_600_000), nonce: b.nonce };
      return { kind: 'settlement', commitmentId: d.id, sign: [slot('buyerSignature', d.terms.buyer, 'MutualSettlement', split), slot('sellerSignature', d.terms.seller, 'MutualSettlement', split)], submit: { method: 'POST', path: `/v1/commitments/${d.id}/settlements`, body: { ...split, buyerSignature: null, sellerSignature: null } }, check: [], defaults: { expiresAt: split.expiresAt } };
    },
  };

  const writes = {
    // Test money for whoever asks.
    faucet(b) {
      const who = String(b.address).toLowerCase(), units = BigInt(b.amount ?? USUAL_GRANT);
      if (!/^0x[0-9a-f]{40}$/.test(who)) throw wrong('address', 'the faucet takes an address');
      if (units < 1n || units > MOST_GRANT) throw wrong('amount', `the largest grant is ${MOST_GRANT}`);
      pay(who, units);
      return { address: who, granted: usd(units), balance: usd(cash(who)), clubId: CLUB };
    },
    // The seller's signed offer. The judge takes it at once, so the first look at the deal already says so.
    async offer({ id, signatures, ...terms }, tag) {
      if (commitmentIdOf(terms) !== id) throw wrong('id', 'the id is not the hash of these terms');
      await signed('CommitmentTerms', terms, signatures?.seller, terms.seller);
      const age = (Date.now() - Date.parse(terms.createdAt)) / 1000;
      if (!(age <= CREATED_AT_BAND.behindSec && age >= -CREATED_AT_BAND.aheadSec)) throw wrong('createdAt', 'these terms were not made just now');
      if (terms.clubId !== CLUB || terms.rulebookHash !== rulebookHash) throw new No(400, 'rulebook_unknown', 'not a club of this server');
      if (terms.price.token !== TOKEN || BigInt(terms.adjudication.fee.amount) < FEE) throw wrong('price', `the price is in ${TOKEN}, and the judge asks for ${FEE}`);
      if (terms.disclosure.level !== 'public') throw wrong('disclosure.level', 'the stand-in keeps public deals only');
      if (store.get(`deal ${id}`)) throw new No(409, 'invalid_state', 'this offer is here already');
      if (tag?.includes(':')) { if (store.get(`tag ${tag}`)) throw wrong('Holdback-Tag', 'this reference already names another deal'); store.set(`tag ${tag}`, id); }
      const d = save({ id, terms, seq: 0, ...(tag ? { tag } : {}) }, 'Offered'), answer = view(d);
      save(d, 'AcceptedByAdjudicator');
      return answer;
    },
    // The buyer signs twice, once for the terms and once for the money. Both count together or not at all.
    async agree(id, { signature, fund: { signature: forTheMoney, ...fund } = {}, ...agree }) {
      const d = needs(dealOf(id), 'AcceptedByAdjudicator'), want = agreement(d, agree.nonce, fund.nonce);
      if (jcs({ agree, fund }) !== jcs(want)) throw wrong('fund', 'this is not the agreement for this deal');
      if (past(agree.expiresAt)) throw new No(400, 'deadline_passed', 'the offer has run out');
      await signed('Agree', agree, signature, agree.buyer);
      await signed('FundingAuthorization', fund, forTheMoney, fund.from);
      const now = needs(dealOf(id), 'AcceptedByAdjudicator');
      if (cash(fund.from) < total(now)) throw new No(409, 'insufficient_funds', `${fund.from} has ${cash(fund.from)} and needs ${total(now)}`);
      pay(fund.from, -total(now));
      return view(save(now, 'Held'));
    },
    // One split, signed by both. The money leaves the hold as it says, the judge's fee goes back to the buyer, and the deal is over.
    async settlements(id, { buyerSignature, sellerSignature, ...split }) {
      const d = needs(dealOf(id), 'Held'), left = (Date.parse(split.expiresAt) - Date.now()) / 1000;
      if (split.type !== 'MutualSettlement' || split.commitmentId !== d.id || split.deliveryHash !== null || split.releaseKey !== false) throw wrong('commitmentId', 'this is not a split of this deal');
      if (!(left > 0 && left <= 86_400)) throw new No(400, 'deadline_passed', 'the split has run out, or runs for more than a day');
      sound(d, split.payouts);
      await signed('MutualSettlement', split, buyerSignature, d.terms.buyer);
      await signed('MutualSettlement', split, sellerSignature, d.terms.seller);
      const now = needs(dealOf(id), 'Held');
      for (const p of split.payouts) pay(p.to.toLowerCase(), p.amount.amount);
      pay(now.terms.buyerPaymentAddress, now.terms.adjudication.fee.amount);
      now.payouts = split.payouts;
      return view(save(now, 'Settled'));
    },
  };

  // A write needs a key of its own. The same key with the same request gets the same answer again, and nothing happens twice.
  async function once(key, print, work) {
    if (typeof key !== 'string' || !/^.{1,255}$/.test(key)) throw wrong('Idempotency-Key', 'a write needs an Idempotency-Key');
    const was = store.get(`key ${key}`);
    if (was && was.print !== print) throw new No(409, 'idempotency_conflict', 'this key was used with another request');
    if (was) return was.answer;
    const answer = await work();
    store.set(`key ${key}`, { print, answer });
    return answer;
  }

  function route(method, path, api, body, tag, key) {
    if (tag !== undefined && !tags) throw wrong('Holdback-Tag', 'this server keeps no tags');
    if (tag !== undefined && !new RegExp(`^${TAG}(:[a-z0-9][a-z0-9_-]{5,47})?$`).test(tag)) throw wrong('Holdback-Tag', 'not a tag this server lists');
    const [, , what, id, step] = path.split('/');
    // On a deal that is there already a tag is a check: it must be the deal's own, or its label.
    if (tag !== undefined && what === 'commitments' && id && ![dealOf(id).tag, dealOf(id).tag?.split(':')[0]].includes(tag)) throw wrong('Holdback-Tag', 'this deal carries another tag');
    if (method === 'GET') return reads(path, api);
    if (what === 'prepare' && Object.hasOwn(prepares, id)) return prepares[id](body);
    const work = path === '/v1/faucet' ? () => writes.faucet(body) : path === '/v1/commitments' ? () => writes.offer(body, tag) : what === 'commitments' && ['agree', 'settlements'].includes(step) ? () => writes[step](id, body) : null;
    if (!work) throw new No(404, 'not_found', path);
    return once(key, jcsHash([path, tag ?? null, body]), work);
  }

  return async function ask(url, init = {}) {
    const { origin, pathname } = new URL(url), head = new Headers(init.headers);
    if (!STAND_IN.includes(origin)) throw new Error(`the stand-in is not ${origin}`);
    let status = 200, answer;
    try { answer = await route(init.method ?? 'GET', pathname, origin, init.body === undefined ? undefined : JSON.parse(init.body), head.get('holdback-tag') ?? undefined, head.get('idempotency-key')); } catch (e) { if (!(e instanceof No)) throw e; status = e.status; answer = e.body; }
    return new Response(JSON.stringify(answer), { status, headers: { 'content-type': status === 200 ? 'application/json' : 'application/problem+json' } });
  };
}
