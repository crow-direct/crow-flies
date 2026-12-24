// Game IDs. They start with GAME, use no letter that a hex deal ID uses in the same shape, and carry a check character.
const SET = '23456789CDFGHJKMNPQRTVWXYZ'.split(''); // no 0 O 1 I L, no vowels that spell words, no B 8 mix-up
const sum = (s) => { let n = 0; for (let i = 0; i < s.length; i++) n = (n * 31 + SET.indexOf(s[i]) + 1) % 676; return SET[n % 26]; };
export function newGameId() {
  let s = '';
  for (const b of crypto.getRandomValues(new Uint8Array(32))) { if (b < 234) s += SET[b % 26]; if (s.length === 8) break; }
  return `GAME-${s.slice(0, 4)}-${s.slice(4)}-${sum(s)}`;
}
export function isGameId(x) { const m = /^GAME-([2-9A-Z]{4})-([2-9A-Z]{4})-([2-9A-Z])$/.exec(x ?? ''); return Boolean(m) && [...m[1] + m[2]].every((c) => SET.includes(c)) && sum(m[1] + m[2]) === m[3]; }

// The same ID as Crow's servers know it: a public tag on the deal, `gameplay:game-7q4k-m2xd-6`. The rule is in Crow's note
// on game IDs. Everything about its shape is in this file and nowhere else.
export const TAG = 'gameplay', TAG_HEADER = 'holdback-tag';
export function tagOf(id) { if (!isGameId(id)) throw new Error('not a game ID'); return `${TAG}:${id.toLowerCase()}`; }
export function gameOf(tag) { const m = /^gameplay:([a-z0-9-]{16})$/.exec(tag ?? ''), id = m?.[1].toUpperCase(); return isGameId(id) ? id : null; }

const A = ['Loading', 'Night', 'Cold', 'Second', 'Paper', 'North', 'Heavy', 'Spare', 'Quiet', 'Early', 'Dry', 'Plain', 'Long', 'Grey', 'Open', 'Flat', 'Slow', 'Last', 'Blue', 'Iron'];
const B = ['Dock', 'Pallet', 'Courier', 'Crane', 'Ledger', 'Freight', 'Gasket', 'Ladder', 'Runway', 'Antenna', 'Concrete', 'Forklift', 'Manifest', 'Bearing', 'Ballast', 'Conveyor', 'Parcel', 'Scaffold', 'Turbine', 'Weather'];
export function newHandle() { const r = crypto.getRandomValues(new Uint32Array(3)); return `${A[r[0] % A.length]} ${B[r[1] % B.length]} ${10 + (r[2] % 990)}`; }
export const token = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, '-').replace(/\//g, '_');
export const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
