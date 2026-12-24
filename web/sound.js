// Whether there is sound, and the one place it comes from. The music itself is in glide/score.js.
import { svg } from './draw.js';
import { store } from './lib.js';
let ctx = null;
export const music = () => store.get('crow-sound') !== 'off';
export const setSound = (yes) => store.set('crow-sound', yes ? 'on' : 'off');
export const speaker = (yes) => svg('svg', { viewBox: '0 0 18 18', 'aria-hidden': 'true' }, svg('path', { d: 'M2 6.5h3.2L9.5 3v12L5.2 11.5H2Z', fill: 'currentColor' }), svg('path', { d: yes ? 'M12 6.2c1.6 1.6 1.6 4 0 5.6M14.2 4c2.8 2.8 2.8 7.2 0 10' : 'M12 6.7l4.6 4.6M16.6 6.7l-4.6 4.6', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }));
export function sounds(flying = false) { if (!(flying && music())) return null; try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch { return null; } }
