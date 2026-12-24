// The Crow deal of a flight, in one line on the landing card, with the way to the whole record.
import { h } from './lib.js';

const T = { done: (n) => (n > 1 ? `All ${n} jobs were one Crow deal.` : 'This flight was one Crow deal.'), wait: 'Both sides are signing the deal.', back: 'The deal was called off.', none: 'This flight could not be saved as a deal.', see: 'See the deal' };

// `record` is what POST /api/flight/land and GET /api/flight/<id> answer. Null means there was no answer.
export function receipt(record) {
  if (!record) return h('p', { class: 'receipt' }, T.none);
  return h('p', { class: 'receipt' }, record.split ? T.done((record.lines ?? []).filter((l) => l.what === 'offer').length) : ['Refunded', 'Expired'].includes(record.state) ? T.back : T.wait, ' ', h('a', { href: `/deal/${record.id}`, target: '_blank', rel: 'noopener' }, T.see));
}
