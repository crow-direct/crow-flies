// The page around the flight: one door in, and the same door again after a landing. /deal/<ID> is the page of the deal behind a flight.
import { h, store } from './lib.js';
import { allow } from './glide/tilt.js';
import { dealPage } from './deal.js';
import { downhill } from './down.js';

let leave = null;
function front() {
  leave?.(); leave = null; const best = Number(store.get('crow-hill') ?? 0);
  document.getElementById('main').replaceChildren(h('h1', {}, 'As the crow flies'), h('p', {}, 'You are the crow. Carry messages for money. Fly until it runs out.'),
    // A phone gives its tilt only to a page that asks during a tap. That is why it is asked for here.
    h('button', { type: 'button', class: 'go huge', onclick: async (e) => { e.currentTarget.disabled = true; allow(); leave = await downhill(front); } }, 'Fly'),
    ...(best ? [h('p', { class: 'k' }, `Your best is ${best}.`)] : []), h('p', { class: 'k' }, 'Test coins, worth nothing.'));
}
const deal = /^\/deal\/([^/]+)/.exec(location.pathname)?.[1];
if (deal) { document.body.classList.add('paper'); document.title = 'The deal of a flight'; dealPage(deal, document.getElementById('main')); } else front();
