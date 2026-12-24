// How long can people play nonstop before a limit stops them? For one Crow deal per offer, per flight and per session.
// Run: node tools/caps.js        The answers are in docs/one-deal.md. All numbers are here at the top. Change one and run it again.
import { pathToFileURL } from 'node:url';

/* How people play. These are assumptions: nobody has been watched for an hour. */
export const PLAY = { offers: 12, offerEvery: 10, flightEvery: 240, session: 3600 }; // offers in a flight; seconds from offer to offer, from take-off to take-off, and in a session
const PLAYERS = [1, 20, 1000], GWEI = [1, 20]; // 20 gwei is the most Crow's relayer pays (Crow's docs/operations.md)

/* What one deal costs. */
// Gas, transactions and posts: receipts of real deals on the test network. A delivered deal is offered, funded, delivered and decided. A split deal is offered, funded and split.
// Gets: counted from the game's client. They grow by 5 for every look that waits for a block, so take them as "about".
// `writes` and `reads` are what Crow counts at its busier server. There `prepare` is a read, and the discovery file is free. Reads are rounded up.
const DELIVERED = { gas: 926_606, transactions: 3, posts: 7, gets: 33, writes: 4, reads: 20 };
const SPLIT = { gas: 744_414, transactions: 2, posts: 6, gets: 31, writes: 3, reads: 20 };

/* The three shapes: when the deal of a player with number `k` starts, and how much test money it holds. */
const { offers, offerEvery, flightEvery, session } = PLAY;
export const SHAPES = {
  'a deal per offer': { deal: DELIVERED, start: (k) => Math.floor(k / offers) * flightEvery + (k % offers) * offerEvery, anHour: (offers * 3600) / flightEvery, hold: 20 },
  'a deal per flight': { deal: SPLIT, start: (k) => k * flightEvery, anHour: 3600 / flightEvery, hold: 500 },
  'a deal per session': { deal: SPLIT, start: (k) => k * session, anHour: 3600 / session, hold: (500 * session) / flightEvery },
};

/* The limits. `deals` is how many deals start before it stops everybody, `a minute` is a speed. Days are UTC. */
const FEE = 10; // set aside for the judge with every hold
export const LIMITS = [
  // The game's own.
  ['real deals a day, this game', { deals: () => 20 }, 'worker/src/bridge.js'],
  ['test money, asked for 5,000 at a time', { deals: ({ hold }) => Math.floor(5000 / (hold + FEE)), again: 3600 }, 'worker/src/bridge.js; Crow grants once an hour per address (docs/api.md)'],
  ['test money, asked for 1,000,000 at a time', { deals: ({ hold }) => Math.floor(1_000_000 / (hold + FEE)), again: 3600 }, 'worker/src/nonstop.js; the largest grant Crow gives'],
  // Crow's test network, for deals marked as a game. All games in the world share these.
  ['funded game deals a day', { deals: () => 40 }, 'Crow, docs/api.md, gameplay'],
  ['new game deals a day', { deals: () => 120 }, 'Crow, docs/api.md, gameplay'],
  ['writes of game deals, 60 a minute', { most: 60, speed: ({ deal }) => deal.writes }, 'Crow, docs/api.md, gameplay'],
  ['reads of game deals, 600 a minute', { most: 600, speed: ({ deal }) => deal.reads }, 'Crow, docs/api.md, gameplay'],
  // For everyone.
  ['funded deals a day, one client', { deals: () => 100 }, 'Crow, docs/api.md'],
  ['funded deals a day, everybody', { deals: () => 200 }, 'Crow, docs/api.md'],
  ['all requests, 500 in ten seconds', { most: 3000, speed: ({ deal }) => deal.posts + deal.gets }, 'Crow, docs/api.md'],
];

const DAY = 86_400, never = Infinity;
// Everybody takes off at the same moment, and a deal that is one too many stops the player who wanted it.
export function stops(shape, players, [, rule]) {
  if (rule.most) return ((players * shape.anHour) / 60) * rule.speed(shape) > rule.most ? 0 : never;
  const n = rule.deals(shape), at = shape.start(Math.floor(n / players));
  // Test money comes back after a while. If it lasts that long, it never runs out.
  return at >= (rule.again ?? DAY) ? never : at;
}
export const first = (shape, players, limits = LIMITS) => limits.map((l) => ({ name: l[0], at: stops(shape, players, l) })).reduce((a, b) => (b.at < a.at ? b : a));
export const anHour = ({ deal, anHour: n }, players) => { const deals = n * players; return { deals, posts: deals * deal.posts, gets: deals * deal.gets, transactions: deals * deal.transactions, gas: deals * deal.gas }; };
export const eth = (gas, gwei) => (gas * gwei) / 1e9;

const say = (n) => (n >= 100 ? Math.round(n).toLocaleString('en-US') : String(Number(n.toPrecision(3))));
const two = (a, A, b, B) => (b ? `${a} ${A} ${b} ${B}` : `${a} ${A}`);
export const time = (s) => (s === never ? 'not in a day' : s === 0 ? 'at once' : s < 60 ? `${s} s` : s < 3600 ? two(Math.floor(s / 60), 'min', s % 60, 's') : two(Math.floor(s / 3600), 'h', Math.round((s % 3600) / 60), 'min'));
const people = (n) => (n === 1 ? '1 player' : `${say(n)} players`), row = (a) => `| ${a.join(' | ')} |`;

export function tables() {
  const cells = Object.values(SHAPES).flatMap((s) => PLAYERS.map((n) => [s, n])), names = Object.keys(SHAPES);
  const cost = [['', ...names], ['---', ...names.map(() => '---')], ...PLAYERS.flatMap((n) => { const of = Object.values(SHAPES).map((s) => anHour(s, n)); return [
    [`**${people(n)}, one hour**`, ...of.map((x) => `${say(x.deals)} ${x.deals === 1 ? 'deal' : 'deals'}`)], ['posts', ...of.map((x) => say(x.posts))], ['gets', ...of.map((x) => say(x.gets))], ['transactions', ...of.map((x) => say(x.transactions))], ...GWEI.map((g) => [`test ETH at ${g} gwei`, ...of.map((x) => say(eth(x.gas, g)))])]; })];
  const when = [['Limit', ...names.flatMap((s) => PLAYERS.map((n) => `${s.replace('a deal ', '')}, ${say(n)}`))], ['---', ...cells.map(() => '---')], ...LIMITS.map((l) => [l[0], ...cells.map(([s, n]) => time(stops(s, n, l)))])];
  // Gas is no limit of a kind that says no. The question there is how long a given sum lasts.
  const lasts = GWEI.map((g) => [`1 test ETH, at ${g} gwei`, ...cells.map(([s, n]) => { const secs = 3600 / eth(anHour(s, n).gas, g); return secs >= 2 * DAY ? `${say(Math.round(secs / DAY))} days` : time(secs < 60 ? Math.round(secs) : Math.round(secs / 60) * 60); })]);
  return { cost: cost.map(row), when: [...when, ...lasts].map(row) };
}

/* The study that came before this tool worked its table out by hand. Same answer? */
const STUDY = [
  // shape, players: deals, posts, gets, transactions, gas in millions, test ETH at 1 gwei
  ['a deal per offer', 1, 180, 1260, 5940, 540, 167, .167], ['a deal per flight', 1, 15, 90, 465, 30, 11.2, .0112], ['a deal per session', 1, 1, 6, 31, 2, .74, .00074],
  ['a deal per offer', 20, 3600, 25200, 118800, 10800, 3336, 3.34], ['a deal per flight', 20, 300, 1800, 9300, 600, 223, .223], ['a deal per session', 20, 20, 120, 620, 40, 14.9, .0149],
];
// shape, players, number of the limit in the list above, seconds
const STUDY_STOPS = [['a deal per offer', 1, 0, 180], ['a deal per offer', 1, 3, 420], ['a deal per offer', 20, 0, 10], ['a deal per flight', 1, 1, 2160], ['a deal per flight', 1, 0, 4800], ['a deal per flight', 1, 3, 9600], ['a deal per flight', 20, 0, 240]];
export function against() {
  const near = (a, b) => a === b || Math.abs(a / b - 1) < .01, out = [];
  for (const [s, n, ...said] of STUDY) { const x = anHour(SHAPES[s], n), mine = [x.deals, x.posts, x.gets, x.transactions, x.gas / 1e6, eth(x.gas, 1)]; said.forEach((v, i) => out.push({ what: `${s}, ${people(n)}, ${['deals', 'posts', 'gets', 'transactions', 'million gas', 'test ETH'][i]}`, study: v, here: mine[i], same: near(mine[i], v) })); }
  for (const [s, n, l, v] of STUDY_STOPS) { const here = stops(SHAPES[s], n, LIMITS[l]); out.push({ what: `${s}, ${people(n)}, ${LIMITS[l][0]}`, study: time(v), here: time(here), same: near(here, v) }); }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { cost, when } = tables(), check = against(), other = check.filter((c) => !c.same);
  console.log(`A flight has ${offers} offers, one every ${offerEvery} s, and the next flight starts ${flightEvery / 60} minutes after the last one.\n\nWhat an hour costs\n\n${cost.join('\n')}\n\nWhen each limit stops the first player, if everybody takes off at the same moment\n\n${when.join('\n')}\n\nWhat stops them first`);
  for (const [name, s] of Object.entries(SHAPES)) for (const n of PLAYERS) { const f = first(s, n, LIMITS.filter((l) => l !== LIMITS[1])); console.log(`  ${name}, ${people(n)}: ${f.at === never ? 'nothing within a day' : `${f.name}, ${time(f.at)}`}`); }
  console.log(`\nWhere the limits are written down`); for (const [name, , from] of LIMITS) console.log(`  ${name}: ${from}`);
  console.log(`\nAgainst the study: ${check.length - other.length} of ${check.length} numbers agree.`); for (const c of other) console.log(`  ${c.what}: the study said ${c.study}, this says ${c.here}`);
}
