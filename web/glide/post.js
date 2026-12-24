// The message a crow carries: the envelope, the hook it hangs from, the yellow box it goes into, and the same three as small signs.
// A deal is picked up, flown and dropped off. So nobody has to be told what a deal is.
import { light as L, Shape } from './gl.js';
import { svg } from '../draw.js';

const none = [0, 0], DIM = L('#15181c'), PAPER = L('#fbf6ea'), SHADE = L('#dccfb4'), EDGE = L('#a8997c'), SEAL = L('#f66b43', 1.5), IRON = L('#2b3b34'), YELLOW = L('#f5b90a');

// An envelope one metre wide, seen the same from both sides. Its middle is at nought.
export function letter() {
  const s = new Shape(); s.box(0, -.35, 0, 1, .7, .05, PAPER, none);
  for (const k of [-1, 1]) { const z = k * .031, n = [0, 0, k], p = (x, y, more = 0) => [x, y, z + k * more]; s.quad(p(-.5, .35), p(.5, .35), p(0, -.04), p(0, -.04), SHADE, none, n); for (const e of [-1, 1]) { s.pipe([[...p(e * .5, .35, .004), .013], [...p(0, -.04, .004), .013]], 4, EDGE, none); s.pipe([[...p(e * .5, -.35, .002), .008], [...p(e * .13, .02, .002), .008]], 4, EDGE, none); } const at = s.corner(p(0, -.02, .02), n, SEAL, none); for (let i = 0; i <= 12; i++) { const a = (i / 12) * 6.2832; s.corner(p(Math.cos(a) * .115, -.02 + Math.sin(a) * .115, .02), n, SEAL, none); if (i) s.i.push(at, at + i, at + i + 1); } }
  return s;
}
// A pole of one metre, to be stretched, and an arm of one metre with a thread at its end. In the old days a moving train took its mail from such a hook.
export function pole() { const s = new Shape(); s.pipe([[0, 0, 0, .11], [0, 1, 0, .07]], 7, IRON, none); return s; }
export function arm() { const s = new Shape(); s.pipe([[0, 0, 0, .07], [1, .12, 0, .035]], 6, IRON, none); s.pipe([[0, -.9, 0, .035], [.22, .02, 0, .03]], 5, IRON, none); s.ball(0, .08, 0, .1, .1, .1, IRON, 7, none); s.pipe([[1, .12, 0, .008], [1, -.62, 0, .008]], 3, DIM, none); return s; }
export function letterbox() {
  const s = new Shape(); s.box(0, 0, 0, 1.3, 1, .9, YELLOW, none); s.pipe([[-.65, 1, 0, .45], [.65, 1, 0, .45]], 16, YELLOW, none); s.box(0, -.12, 0, 1.4, .12, 1, DIM, none);
  for (const x of [-.65, .65]) { const n = [Math.sign(x), 0, 0], at = s.corner([x, 1, 0], n, YELLOW, none); for (let i = 0; i <= 12; i++) { const a = (i / 12) * 3.1416; s.corner([x, 1 + Math.sin(a) * .45, Math.cos(a) * .45], n, YELLOW, none); if (i) s.i.push(at, at + i, at + i + 1); } }
  s.box(0, .74, -.46, .92, .15, .04, DIM, none); s.box(0, .92, -.49, 1, .05, .1, YELLOW, none); s.box(0, .3, -.46, .5, .24, .03, PAPER, none); return s;
}

// The same as signs. `letter`, `ring` and `box` are what a crow does one after the other, `thing` is what gets in the way.
const line = (d, more = {}) => svg('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round', ...more });
const SIGNS = {
  letter: () => [line('M2 3H18V14H2Z'), line('M2 3.5L10 9.5L18 3.500')], ring: () => [svg('circle', { cx: 10, cy: 8.5, r: 5, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 })],
  box: () => [line('M3 15.5V7.5A5 5 0 0 1 8 2.5H12A5 5 0 0 1 17 7.5V15.5Z', { fill: '#f5b90a' }), line('M6.5 8H13.500')], thing: () => [svg('path', { d: 'M10 3L17 15H3Z', fill: '#b0233c' })],
};
export const sign = (kind) => svg('svg', { class: `sign is-${kind}`, viewBox: '0 0 20 17', 'aria-hidden': 'true' }, ...SIGNS[kind]());
// What stop `i` of `n` is.
export const stopKind = (i, n) => (i === 0 ? 'letter' : i === n - 1 ? 'box' : 'ring');
