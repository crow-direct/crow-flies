// Draws the world for one eye, many times a second: shadows first, then everything, then the light that spills over.
import { add, axes, clamp, Copies, flat, lens, light, look, Loose, mix, mul, picture, program, Shape, times } from './gl.js';
import * as S from './shaders.js';
import { blade, build, crow, hoop, Land, net, SKIES, wayThrough } from './world.js';

export const ORANGE = light('#f66b43');
export class Stage {
  // `trail` is the endless land with its own world; without it there is one valley with three stops.
  constructor(canvas, { kind, sky, marks, wide, seed, few = false, trail = null }) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no 3D here');
    this.canvas = canvas; this.few = few; this.sky = SKIES[sky]; this.land = trail ?? new Land(kind); this.way = trail ? null : wayThrough(this.land, marks, wide); this.time = 0; this.scale = 1; this.slow = 0; this.seen = 0; this.dead = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.dead = true; });
    // Colours brighter than white need more than eight bits. Where the card cannot do that, the picture is a little flatter.
    this.hdr = Boolean(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float')); this.inner = this.hdr ? gl.R11F_G11F_B10F : gl.RGBA8; this.type = this.hdr ? gl.UNSIGNED_INT_10F_11F_11F_REV : gl.UNSIGNED_BYTE; this.form = this.hdr ? gl.RGB : gl.RGBA;
    this.samples = Math.min(4, Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, this.inner, gl.SAMPLES) ?? [0])));
    const over = (text) => (trail ? text.replace(S.PLAIN, S.LONG) : text);
    this.p = Object.fromEntries(Object.entries({ thing: S.THING, leaf: S.LEAF, dark: S.DARK, darkleaf: S.DARKLEAF, ground: S.GROUND, house: S.HOUSE, grass: S.GRASS, sky: S.SKY, crow: S.CROW, darkcrow: S.DARKCROW, ribbon: S.RIBBON, ring: S.RING, dots: S.DOTS, puff: S.PUFF, pick: S.PICK, blur: S.BLUR, shaft: S.SHAFT, last: S.LAST }).map(([k, v]) => [k, program(gl, k, over(v.vs), over(v.fs))]));
    const one = [[0, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0]], world = trail ? trail.world : build(this.land, this.way, seed, this.sky, few);
    this.world = world; this.parts = world.parts.map((p) => ({ ...p, copies: new Copies(gl, p.shape, p.list) })); this.ground = new Copies(gl, net(few), one); this.bird = new Copies(gl, crow(), one); this.hoop = new Copies(gl, hoop(), one);
    this.ribbon = new Loose(gl, [3, 3, 4], 700); this.lines = new Loose(gl, [3, 3, 4], 700); this.dots = new Loose(gl, [4, 4], 1500); this.puffs = new Loose(gl, [4, 4], 1000); this.empty = gl.createVertexArray();
    this.blades = few ? 9000 : 30000; { const b = blade(), v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(b.v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 44, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(b.i), gl.STATIC_DRAW); gl.bindVertexArray(null); this.grass = { v, n: b.i.length }; }
    let s = 1234567; const some = new Uint8Array(256 * 256 * 4).map(() => { s = (Math.imul(s, 1103515245) + 12345) | 0; return s >>> 16; });
    this.noise = picture(gl, 256, 256, { data: some, wrap: gl.REPEAT }); this.leaf = picture(gl, 128, 128, { data: leafArt(), small: true });
    this.dark = few ? 1024 : 2048; this.shadow = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shadow); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, this.dark, this.dark, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, v] of [[gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.shadowBox = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowBox); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadow, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    this.light();
  }
  // What the sky of the moment means for everything below it.
  light(sky = this.sky) { const k = this.sky = sky; this.still = { uSun: k.sun, uSunL: k.sunL, uAmbS: k.ambS, uAmbG: k.ambG, uHor: k.hor, uGlow: k.glow, uMid: k.mid, uTop: k.top, uFog: k.fog, uMist: k.mist, uLit: k.lit ?? 0, uWet: k.wet ?? 0, uSnow: k.snow ?? 0, uCloud: k.shade ?? 0, uSmall: 1 / this.dark, uNoise: 0, uShadow: 1, uLeaf: 2, uFar: 1, uStars: k.stars ?? 0, uBow: k.bow ?? 0, uCover: k.cloud, uCloudHi: k.hi, uCloudLo: k.lo }; }
  // The size on the screen, and all the pictures that go with it.
  size(w, h, dense) {
    const gl = this.gl, k = Math.min(dense, Math.sqrt((this.few ? 1.1e6 : 2.6e6) / (w * h))) * this.scale, W = Math.max(64, Math.round(w * k)), H = Math.max(64, Math.round(h * k)); if (W === this.W && H === this.H) return; this.W = W; this.H = H; this.canvas.width = W; this.canvas.height = H; this.wide = W / H;
    for (const t of this.old ?? []) t(); this.old = [];
    const store = (f, at) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (this.samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, f, W, H); else gl.renderbufferStorage(gl.RENDERBUFFER, f, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); this.old.push(() => gl.deleteRenderbuffer(r)); }, frame = () => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); this.old.push(() => gl.deleteFramebuffer(f)); return f; };
    this.main = frame(); store(this.inner, gl.COLOR_ATTACHMENT0); store(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT);
    const paper = (a, b) => { const f = frame(), t = picture(gl, a, b, { inner: this.inner, kind: this.form, type: this.type }); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); this.old.push(() => gl.deleteTexture(t)); return { f, t, w: a, h: b }; }, q = [Math.max(16, W >> 2), Math.max(16, H >> 2)], e = [Math.max(8, W >> 3), Math.max(8, H >> 3)];
    this.pic = paper(W, H); this.a = paper(...q); this.b = paper(...q); this.shafts = paper(...q); this.c = paper(...e); this.d = paper(...e);
  }
  tex(at, t) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + at); gl.bindTexture(gl.TEXTURE_2D, t); }
  full(to, p, ...values) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null); gl.viewport(0, 0, to?.w ?? this.W, to?.h ?? this.H); p.use(...values); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  // `eye` and `to` are places in the bent world; `b` is the bird in the straight one.
  draw({ eye, to, up, tall, b, rings, flash = 0, mates = [], fog = 0 }) {
    const gl = this.gl, k = this.sky; if (this.dead || !this.W) return;
    const cam = axes(eye, to, up), far = 2600, view = times(lens(tall, this.wide, .25, far), look(eye, cam)), t = Math.tan(tall / 2), z = eye[2];
    this.view = view; this.cam = cam; this.lensAt = [t * this.wide, t];
    // The light looks at the piece of world just ahead. It moves in whole dots of its own picture, so that edges stand still.
    const half = 62, sun = axes([0, 0, 0], mul(k.sun, -1), [0, 0, 1]), step = (2 * half) / this.dark, at = [b.x + this.land.bend(b.z + 34), this.land.fall(b.z + 34) + 6, b.z + 34], put = [sun.r, sun.u].map((v) => Math.round((v[0] * at[0] + v[1] * at[1] + v[2] * at[2]) / step) * step), deep = sun.f[0] * at[0] + sun.f[1] * at[1] + sun.f[2] * at[2];
    const from = add(add(mul(sun.r, put[0]), mul(sun.u, put[1])), mul(sun.f, deep - 190)), sm = times(flat(half, 0, 380), look(from, sun));
    const common = { ...this.still, ...this.land.uniforms, uTime: this.time, uCam: eye, uRight: cam.r, uUp: cam.u, uVP: view, uSM: sm, uBird: [b.x, b.y, b.z], uFog: k.fog + fog * .015 }, birds = [b, ...mates].map((q) => ({ uTurn: q.turn, uAt: [q.x + (q.dx ?? 0), q.y + (q.dy ?? 0), q.z + (q.dz ?? 0)], uSize: q.size, uWing: q.wing })), flock = (p) => { for (const q of birds) { p.set(q); this.bird.draw(); } };
    this.tex(0, this.noise); this.tex(2, this.leaf); this.tex(1, null);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowBox); gl.viewport(0, 0, this.dark, this.dark); gl.clear(gl.DEPTH_BUFFER_BIT);
    const low = { ...common, uVP: sm, uRight: sun.r, uUp: sun.u }; gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    this.p.dark.use(low); for (const p of this.parts) if (p.program !== 'leaf' && p.dark !== false) p.copies.draw(p.all ? -1e9 : z - 45, p.all ? 1e9 : z + 125);
    this.p.darkleaf.use(low); for (const p of this.parts) if (p.program === 'leaf') p.copies.draw(z - 45, z + 125);
    this.p.darkcrow.use(low); flock(this.p.darkcrow); gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.main); gl.viewport(0, 0, this.W, this.H); gl.clear(gl.DEPTH_BUFFER_BIT); this.tex(1, this.shadow);
    this.p.crow.use(common); flock(this.p.crow);
    for (const name of ['house', 'thing']) { const p = this.p[name]; p.use(common); for (const q of this.parts) if (q.program === name) { p.set({ uFar: q.far ?? 1 }); q.copies.draw(q.all ? -1e9 : z - 50, q.all ? 1e9 : z + (name === 'house' ? 760 : 420)); } }
    this.p.ground.use(common); this.ground.draw();
    this.p.grass.use(common); gl.bindVertexArray(this.grass.v); gl.drawElementsInstanced(gl.TRIANGLES, this.grass.n, gl.UNSIGNED_SHORT, 0, this.blades);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); this.p.leaf.use(common); for (const p of this.parts) if (p.program === 'leaf') p.copies.draw(z - 60, z + 700); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.depthFunc(gl.LEQUAL); this.p.sky.use(common, { uAhead: cam.f, uLens: this.lensAt }); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.depthMask(false);
    if (this.puffs.n) { this.p.puff.use(common); this.puffs.draw(gl.TRIANGLES); }
    this.p.ribbon.use(common); this.lines.draw(gl.LINES);
    this.p.ring.use(common); for (const r of rings) { this.p.ring.set({ uRing: [r.x, r.y, r.z, r.r], uTint: r.tint, uPulse: r.pulse }); this.hoop.draw(); }
    gl.depthMask(true); this.p.ribbon.use(common); this.ribbon.draw(gl.TRIANGLE_STRIP); gl.depthMask(false);
    this.p.dots.use(common, { uTall: this.H / (2 * t) }); this.dots.draw(gl.POINTS);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.main); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.pic.f); gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    const one = [1 / this.a.w, 1 / this.a.h], two = [1 / this.c.w, 1 / this.c.h];
    this.tex(0, this.pic.t); this.full(this.a, this.p.pick, { uPic: 0, uStep: [2 / this.W, 2 / this.H] });
    // Where the sun stands on the screen. Shafts of light only when it is in front.
    const s = [0, 1, 2].map((i) => k.sun[0] * [cam.r, cam.u, cam.f][i][0] + k.sun[1] * [cam.r, cam.u, cam.f][i][1] + k.sun[2] * [cam.r, cam.u, cam.f][i][2]), before = clamp(s[2] * 2, 0, 1), spot = [.5 + (.5 * s[0]) / (Math.max(s[2], .05) * this.lensAt[0]), .5 + (.5 * s[1]) / (Math.max(s[2], .05) * this.lensAt[1])];
    this.tex(0, this.a.t); this.full(this.shafts, this.p.shaft, { uPic: 0, uFrom: spot, uWide: this.wide }); this.full(this.b, this.p.blur, { uPic: 0, uStep: [one[0], 0] });
    this.tex(0, this.b.t); this.full(this.c, this.p.blur, { uPic: 0, uStep: [0, one[1]] }); this.tex(0, this.c.t); this.full(this.d, this.p.blur, { uPic: 0, uStep: [two[0], 0] }); this.tex(0, this.d.t); this.full(this.c, this.p.blur, { uPic: 0, uStep: [0, two[1]] });
    this.tex(0, this.pic.t); this.tex(1, this.c.t); this.tex(2, this.shafts.t); this.full(null, this.p.last, { uPic: 0, uBloom: 1, uShafts: 2, uGrade: [k.grade[0], k.grade[1] * before, k.grade[2], k.grade[3]], uTone: k.tone, uTime: this.time % 7, uFlash: flash });
  }
  // Where a place of the straight world is seen: 0 to 1 from the left and from the top, and how far ahead.
  spot(p) { const v = this.view, x = p[0] + this.land.bend(p[2]), q = [0, 1, 3].map((r) => v[r] * x + v[4 + r] * p[1] + v[8 + r] * p[2] + v[12 + r]); return { x: .5 + (.5 * q[0]) / Math.abs(q[2] || 1e-6), y: .5 - (.5 * q[1]) / Math.abs(q[2] || 1e-6), far: q[2] }; }
  // A machine that cannot keep up gets a coarser picture, and less grass. If that does not help, the picture was not the reason, and it goes back.
  pace(ms) {
    if (ms > 250 || this.fair) return false; this.seen++; this.slow = mix(this.slow || ms, ms, .06); if (this.seen < 40 || (this.slow < 21 && !this.before) || this.scale < .45) return false; this.seen = 0;
    if (this.before && this.slow > this.before * .86) { this.fair = true; this.scale /= .8; this.blades = Math.round(this.blades / .7); return true; }
    if (this.slow < 21) { this.before = 0; return false; } this.before = this.slow; this.scale *= .8; this.blades = Math.round(this.blades * .7); return true;
  }
  drop() { this.dead = true; this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
// A twig with a handful of leaves, white on nothing.
function leafArt() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; let s = 77; const r = () => { s = (Math.imul(s, 48271) + 11) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 44, l = 10 + r() * 7; x.save(); x.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); x.rotate(r() * 6.283); x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -l * .62, l, 0); x.quadraticCurveTo(0, l * .62, -l, 0); x.fill(); x.restore(); }
  return c;
}
