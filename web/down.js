// The page around the downhill game: start, land, and once more. The best flight is kept on this machine and nowhere else.
// Every flight is one Crow deal. The server names the seed and puts the hold in place; at the landing it gets the list of jobs and adds it up again.
import { call, calm, h, store } from './lib.js';
import { receipt } from './receipt.js';
import { W } from './words.js';

const D = W.ride, KEY = 'crow-hill', wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Keeps the list of a flight: one row for each fork, and what was found on the way.
function book(now) {
  const rows = [], extra = { nuts: 0, tricks: 0 }; let open = null; const done = (ok) => { if (open) { open[3] = ok; open = null; } };
  return { on(e) { if (e.kind === 'agreed') rows.push((open = [e.n, e.side, e.pay, 0, now()])); else if (e.kind === 'no') rows.push([e.n, 0, 0, 0, now()]); else if (e.kind === 'paid') done(1); else if (e.kind === 'missed') done(0); else if (e.kind in extra) extra[e.kind] += e.pay; }, get log() { return [...rows, ['extra', extra.nuts, extra.tricks]]; } };
}

// Gives back what takes it off the page again. `leave` is called when the player has had enough.
export async function downhill(leave) {
  let game = null, off = false; const best = () => Number(store.get(KEY) ?? 0);
  const no = (text) => { const box = h('section', { class: 'tag lost' }, h('h2', {}, D.cannot), h('p', {}, text), h('button', { type: 'button', class: 'go', onclick: leave }, D.end.back)); document.getElementById('main').replaceChildren(box); };
  try { const c = document.createElement('canvas').getContext('webgl2'); if (!c) { no(D.needs); return () => {}; } c.getExtension('WEBGL_lose_context')?.loseContext(); } catch { no(D.needs); return () => {}; }
  // Without an answer the crow flies all the same, only without a deal behind it.
  const deal = () => Promise.race([call('/api/flight', {}).catch(() => null), wait(2500).then(() => null)]);
  const [{ ride }, first] = await Promise.all([import('./glide/ride.js'), deal()]); if (off) return () => {};
  async function once(flight) {
    const old = game, list = book(() => Math.floor(game.purse.t)), mine = (game = ride({ seed: flight?.seed ?? String(Math.random()), words: D, best: best(), calm: calm(), on: list.on })); document.body.append(game.root); old?.close();
    const before = best(), r = await game.go(); if (off) return; if (r.earned > before) store.set(KEY, String(r.earned));
    const E = D.end, slip = h('div', { class: 'slip', 'aria-live': 'polite' }), again = h('button', { type: 'button', class: 'go huge', onclick: async () => { again.disabled = true; const next = await deal(); if (!off) once(next); } }, E.again);
    game.root.append(h('div', { class: 'landing' }, h('h2', {}, E.head, ' ', h('b', {}, String(r.earned))), h('p', {}, [E.why(r), !before ? null : r.earned > before ? E.beat(before) : E.best(before)].filter(Boolean).join(' ')), h('ul', {}, E.list(r).map((t) => h('li', {}, t))), again, h('button', { type: 'button', class: 'plain', onclick: leave }, E.back), slip)); game.root.classList.add('paused'); again.focus({ preventScroll: true });
    if (!flight) return;
    // Both sides sign the split. Most times it is there at once; on the test network it can take a minute.
    for (let i = 0, rec = null; i < 14 && !off && game === mine; i++) { rec = await (i ? call(`/api/flight/${flight.id}`) : call('/api/flight/land', { id: flight.id, log: list.log })).catch(() => null); if (!rec) { if (!i) { slip.replaceChildren(receipt(null)); return; } } else { slip.replaceChildren(receipt(rec)); if (rec.split || ['Refunded', 'Expired'].includes(rec.state)) return; } await wait(6000); }
  }
  once(first); return () => { off = true; game?.close(); };
}
