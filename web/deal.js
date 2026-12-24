// The deal behind one flight, on a page that somebody who has just flown can read. It draws the record of GET /api/flight/<id>.
// `shown` turns a record into words and numbers and touches no page, so the tests can read it. `dealPage` puts them on the page.
// The record calls the agent that pays "city". Nobody meets a city in the game, so this page says what it did: it hired you.
import { call, h } from './lib.js';

const T = {
  loading: 'Loading', again: 'Look again',
  head: (you, back) => [`${n(you)} to you.`, `${n(back)} back.`],
  when: ['Take-off', 'Every job', 'Landing'],
  hold: 'on hold. The agent that hired you put it there. It is the most a flight can pay.',
  lines: (jobs) => (jobs ? 'signed lines: one for each job, and one for nuts and tricks. Your agent and the other one signed them all.' : 'signed line, for nuts and tricks. There is no job on the list. Your agent and the other one signed it.'),
  split: (back) => `to you, in one payment. ${back ? `The other ${n(back)} went back to that agent.` : 'Nothing went back.'}`,
  nothing: 'to you. The whole hold went back to that agent.',
  over: (earned) => `to you. That is the whole hold. You earned ${n(earned)}, but a deal pays no more than its hold.`,
  flying: 'What flying cost you is not in here. It only decides when you land.',
  list: 'Your jobs, line by line', cols: ['Job', 'Stops', 'Price', '', 'Total'], ok: 'delivered', missed: 'missed', extra: 'Nuts and tricks',
  // A flight that is not paid yet: what to say instead of the numbers.
  air: [['Still in the air.'], 'You are paid at landing.'],
  wait: [['Not paid yet.'], 'Both sides still have to sign. That can take a minute.'],
  stuck: [['This deal is stuck.'], 'Something broke on our side. If that is not fixed in time, everything on hold goes back to the agent that hired you.'],
  off: [['This deal was called off.'], 'You were not paid. Everything on hold went back to the agent that hired you.'],
  gone: 'There is no such flight. Flights are kept for a day.', lost: ['No deal to show.'],
  here: 'This deal was made inside the game, by the rules of Crow, a service for deals between agents. It used no network, and it is test money, worth nothing.',
  live: 'This deal ran on Crow, on a test network. It is test money, worth nothing.',
  dev: 'For developers', id: 'ID of the hold', hash: 'Hash of the last line', asked: 'Requests', calls: (posts, gets) => `${n(posts + gets)}: ${n(posts)} posts and ${n(gets)} gets`,
  names: 'In the record, "city" is the agent that hired you and "crow" is yours.', raw: 'The whole record, as JSON',
};
const n = (x) => Number(x).toLocaleString('en-US');

// What the page shows for a record. Every number is the record's own. The page adds nothing up by itself.
export function shown(r) {
  const lines = r.lines ?? [], jobs = lines.filter((l) => l.what === 'offer').length, all = r.hold.coins;
  const kind = r.split ? 'done' : ['Refunded', 'Expired'].includes(r.state) ? 'off' : r.trouble ? 'stuck' : r.landed ? 'wait' : 'air';
  const you = r.split?.crow.coins, back = r.split?.city.coins, earned = r.earned?.coins ?? 0;
  const paid = !you ? T.nothing : earned > you ? T.over(earned) : T.split(back);
  let job = 0;
  return {
    kind, head: r.split ? T.head(you, back) : T[kind][0], text: r.split ? null : T[kind][1], share: r.split ? [you, back] : null,
    steps: r.split ? [[n(all), T.hold], [n(lines.length), T.lines(jobs)], [n(you), paid]].map(([number, text], i) => ({ when: T.when[i], number, text })) : [],
    rows: lines.map((l) => (l.what === 'offer' ? { name: String(++job), stops: String(l.stops), price: n(l.price.coins), ok: l.delivered, word: l.delivered ? T.ok : T.missed, total: n(l.total.coins) } : { name: T.extra, stops: null, price: n(l.price.coins), ok: true, word: '', total: n(l.total.coins) })),
    where: kind === 'air' ? null : r.live ? T.live : T.here,
    dev: [[T.id, r.deal?.id], [T.hash, lines.at(-1)?.hash], [T.asked, r.calls && T.calls(r.calls.posts, r.calls.gets)]].filter(([, v]) => v),
  };
}

/* The page. */

// The hold as one bar: what went to you, and what went back. The headline says the same in words.
function bar([you, back]) { const parts = [you, back].map((x) => { const i = h('i', {}); i.style.flexGrow = x; return i; }); return h('div', { class: 'dealt-bar', 'aria-hidden': 'true' }, parts); }

const list = (rows) => h('section', { class: 'dealt-list' }, h('h2', {}, T.list), h('table', {},
  h('thead', {}, h('tr', {}, T.cols.map((c, i) => (c ? h('th', { scope: 'col', class: i ? 'n' : null }, c) : h('td', {}))))),
  h('tbody', {}, rows.map((r) => h('tr', { class: r.ok ? null : 'missed' }, h('th', { scope: 'row', colspan: r.stops === null ? '2' : null }, r.name), r.stops === null ? null : h('td', { class: 'n' }, r.stops), h('td', { class: 'n price' }, r.price), h('td', { class: 'word' }, r.word), h('td', { class: 'n' }, r.total))))), h('p', { class: 'where' }, T.flying));

const sheet = (...parts) => h('article', { class: 'tag' }, parts), headline = (parts) => h('h1', { tabindex: '-1' }, parts.map((x) => [h('span', {}, x), ' ']));

const page = (id, s, again) => sheet(
  h('header', {}, headline(s.head), s.share && bar(s.share), s.text && h('p', {}, s.text), s.kind === 'done' || s.kind === 'off' ? null : again),
  s.steps.length ? h('ol', { class: 'dealt-steps', role: 'list' }, s.steps.map((x) => h('li', {}, h('span', { class: 'when' }, x.when), h('b', {}, x.number), h('p', {}, x.text)))) : null,
  s.rows.length ? list(s.rows) : null,
  s.where && h('p', { class: 'where' }, s.where),
  h('details', {}, h('summary', {}, T.dev), h('dl', {}, s.dev.map(([k, v]) => [h('dt', {}, k), h('dd', { class: 'mono' }, v)])), h('p', {}, T.names), h('p', {}, h('a', { href: `/api/flight/${id}`, target: '_blank', rel: 'noopener' }, T.raw))),
);

// Draws the deal of flight `id` into `root`. If something else has taken its place there in the meantime, it draws nothing.
export async function dealPage(id, root) {
  const box = h('div', { class: 'dealt' }, h('p', { class: 'dealt-load' }, T.loading)), real = /^GAME-\w{4}-\w{4}-\w$/.test(id); root.replaceChildren(box);
  const again = h('button', { type: 'button', class: 'plain', onclick: async () => { again.disabled = true; await dealPage(id, root); root.querySelector('.dealt h1')?.focus(); } }, T.again);
  let view; try { if (!real) throw new Error(T.gone); view = page(id, shown(await call(`/api/flight/${id}`)), again); } catch (e) { view = sheet(h('header', {}, headline(T.lost), h('p', {}, e.message || T.gone), e.message === T.gone ? null : again)); }
  if (root.contains(box)) box.replaceChildren(view);
}
