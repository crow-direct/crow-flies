// The least WebGL a small 3D world needs: numbers, shapes, programs and pictures to draw into. x is right, y is up, z is ahead.
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), unit = (a) => mul(a, 1 / (len(a) || 1));
export const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Colours are written as on the page and lit as light, so they are turned into light first.
export const light = (hex, k = 1) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2 * k);
export function dice(seed) { let s = 2166136261; for (const c of String(seed)) s = Math.imul(s ^ c.charCodeAt(0), 16777619); return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// 4 x 4 tables, column by column.
export const times = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
export const axes = (eye, to, up = [0, 1, 0]) => { const f = unit(sub(to, eye)), r = unit(cross(up, f)); return { f, r, u: cross(f, r) }; };
export const look = (eye, { f, r, u }) => new Float32Array([r[0], u[0], f[0], 0, r[1], u[1], f[1], 0, r[2], u[2], f[2], 0, -dot(r, eye), -dot(u, eye), -dot(f, eye), 1]);
export const lens = (tall, wide, near, far) => { const t = 1 / Math.tan(tall / 2); return new Float32Array([t / wide, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) / (far - near), 1, 0, 0, (-2 * far * near) / (far - near), 0]); };
export const flat = (half, near, far) => new Float32Array([1 / half, 0, 0, 0, 0, 1 / half, 0, 0, 0, 0, 2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]);

// A shape is a list of corners: place, which way it faces, colour, and two numbers a program may use (how much it swings, how much it takes the colour of its copy).
export class Shape {
  constructor() { this.v = []; this.i = []; }
  get n() { return this.v.length / 11; }
  corner(p, n, c, a = [0, 0]) { this.v.push(...p, ...n, ...c, ...a); return this.n - 1; }
  tri(a, b, c, col, aux) { const n = unit(cross(sub(b, a), sub(c, a))), k = this.n; for (const p of [a, b, c]) this.corner(p, n, col, aux); this.i.push(k, k + 1, k + 2); return this; }
  quad(a, b, c, d, col, aux, n = unit(cross(sub(b, a), sub(d, a)))) { const k = this.n; for (const p of [a, b, c, d]) this.corner(p, n, col, aux); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this; }
  // From the middle of its floor.
  box(x, y, z, w, h, d, col, aux, top = 1) {
    const X = w / 2, Z = d / 2, T = X * top, U = Z * top, p = [[x - X, y, z - Z], [x + X, y, z - Z], [x + X, y, z + Z], [x - X, y, z + Z], [x - T, y + h, z - U], [x + T, y + h, z - U], [x + T, y + h, z + U], [x - T, y + h, z + U]], a = typeof aux === 'function' ? aux : () => aux;
    for (const [q, n] of [[[0, 1, 5, 4], [0, 0, -1]], [[1, 2, 6, 5], [1, 0, 0]], [[2, 3, 7, 6], [0, 0, 1]], [[3, 0, 4, 7], [-1, 0, 0]], [[4, 5, 6, 7], [0, 1, 0]], [[0, 3, 2, 1], [0, -1, 0]]]) { const k = this.n; for (const j of q) this.corner(p[j], n, col, a(p[j])); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    return this;
  }
  // A pipe through points [x, y, z, r].
  pipe(points, sides, col, aux) {
    const rows = points.map((p, i) => { const f = unit(sub(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)])), r = unit(cross(Math.abs(f[1]) > .9 ? [1, 0, 0] : [0, 1, 0], f)), u = cross(f, r); return Array.from({ length: sides + 1 }, (_, k) => { const a = (k / sides) * Math.PI * 2, n = add(mul(r, Math.cos(a)), mul(u, Math.sin(a))); return this.corner(add(p, mul(n, p[3])), n, typeof col === 'function' ? col(i, k) : col, typeof aux === 'function' ? aux(p) : aux); }); });
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < sides; k++) this.i.push(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i][k], rows[i + 1][k + 1], rows[i + 1][k]);
    return this;
  }
  ball(x, y, z, rx, ry, rz, col, seg = 8, aux) {
    const rows = []; for (let i = 0; i <= seg / 2; i++) { const a = (i / (seg / 2)) * Math.PI, row = []; for (let k = 0; k <= seg; k++) { const b = (k / seg) * Math.PI * 2, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; row.push(this.corner([x + n[0] * rx, y + n[1] * ry, z + n[2] * rz], unit([n[0] / rx, n[1] / ry, n[2] / rz]), col, aux)); } rows.push(row); }
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < seg; k++) this.i.push(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i][k], rows[i + 1][k + 1], rows[i + 1][k]);
    return this;
  }
  // A ring that stands upright and looks along z, as a wheel or a stop does.
  ring(x, y, z, R, r, col, seg = 28, sides = 6, aux, axis = 'z') {
    const rows = []; for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, row = []; for (let k = 0; k <= sides; k++) { const b = (k / sides) * Math.PI * 2, o = R + r * Math.cos(b), s = Math.sin(b), p = [o * Math.cos(a), o * Math.sin(a), r * s], n = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), s], t = (q) => (axis === 'z' ? q : [q[2], q[1], q[0]]); row.push(this.corner(add([x, y, z], t(p)), t(n), col, aux)); } rows.push(row); }
    for (let i = 0; i < seg; i++) for (let k = 0; k < sides; k++) this.i.push(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i][k], rows[i + 1][k + 1], rows[i + 1][k]);
    return this;
  }
}

export function program(gl, name, vs, fs) {
  const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([kind, text]) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); return s; });
  ['aPos', 'aNor', 'aCol', 'aAux', 'iPos', 'iScl', 'iCol'].forEach((a, i) => gl.bindAttribLocation(p, i, a));
  gl.linkProgram(p);
  // Asking is slow, so it is asked once, when the program is first used.
  let ready = false; const at = {};
  const check = () => { ready = true; if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${parts.map((s) => gl.getShaderInfoLog(s)).join(' ')} ${gl.getProgramInfoLog(p)}`); for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(p, i); at[u.name.replace('[0]', '')] = [gl.getUniformLocation(p, u.name), u.type]; } };
  const set = (values) => { for (const k in values) { const u = at[k], v = values[k]; if (!u) continue; const [l, t] = u; if (t === gl.FLOAT) gl.uniform1f(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v); else if (t === gl.FLOAT_MAT3) gl.uniformMatrix3fv(l, false, v); else gl.uniform1i(l, v); } };
  return { use(...values) { if (!ready) check(); gl.useProgram(p); for (const v of values) set(v); }, set };
}

// Many copies of one shape, sorted by how far along they stand, so that only those in sight are drawn. One copy: place, turn, size, luck, colour, how it moves.
export class Copies {
  constructor(gl, shape, list) {
    this.gl = gl; this.count = shape.i.length; this.n = list.length; list.sort((a, b) => a[2] - b[2]); this.z = Float32Array.from(list, (c) => c[2]); this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    this.buffers = [new Float32Array(shape.v), new Float32Array(list.flat())].map((d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[0]); [[3, 0], [3, 12], [3, 24], [2, 36]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o); });
    for (const i of [4, 5, 6]) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } this.from = -1; this.start(0);
    this.big = shape.n > 65535; const e = gl.createBuffer(); this.buffers.push(e); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.big ? new Uint32Array(shape.i) : new Uint16Array(shape.i), gl.STATIC_DRAW); gl.bindVertexArray(null);
  }
  // Other copies of the same shape. `list` is one long row of numbers, twelve for each copy, already sorted by how far along they stand.
  fill(list) { const gl = this.gl; this.n = list.length / 12; this.z = Float32Array.from({ length: this.n }, (_, i) => list[i * 12 + 2]); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[1]); gl.bufferData(gl.ARRAY_BUFFER, list, gl.DYNAMIC_DRAW); }
  start(k) { if (k === this.from) return; const gl = this.gl; this.from = k; gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[1]); [4, 5, 6].forEach((i, j) => gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, k * 48 + j * 16)); }
  draw(z0 = -1e9, z1 = 1e9) {
    if (!this.n) return; let a = 0, b = this.n; while (a < b && this.z[a] < z0) a++; while (b > a && this.z[b - 1] > z1) b--; if (a === b) return;
    const gl = this.gl; gl.bindVertexArray(this.vao); this.start(a); gl.drawElementsInstanced(gl.TRIANGLES, this.count, this.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0, b - a);
  }
  drop() { this.gl.deleteVertexArray(this.vao); for (const b of this.buffers) this.gl.deleteBuffer(b); }
}

// A buffer that is written anew in every picture: the ribbon, and everything that is a point.
export class Loose {
  constructor(gl, sizes, most) { const all = sizes.reduce((a, b) => a + b, 0); this.gl = gl; this.all = all; this.data = new Float32Array(all * most); this.n = 0; this.vao = gl.createVertexArray(); this.b = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW); let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, all * 4, o * 4); o += n; }); gl.bindVertexArray(null); }
  clear() { this.n = 0; }
  put(...v) { if ((this.n + 1) * this.all <= this.data.length) this.data.set(v, this.n++ * this.all); }
  draw(mode) { if (!this.n) return; const gl = this.gl; gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, this.n * this.all)); gl.drawArrays(mode, 0, this.n); }
}

export function picture(gl, w, h, { inner = gl.RGBA8, kind = gl.RGBA, type = gl.UNSIGNED_BYTE, data = null, near = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE, small = false } = {}) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (data instanceof HTMLCanvasElement) gl.texImage2D(gl.TEXTURE_2D, 0, inner, kind, type, data); else gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, kind, type, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, small ? gl.LINEAR_MIPMAP_LINEAR : near); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); if (small) gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}
