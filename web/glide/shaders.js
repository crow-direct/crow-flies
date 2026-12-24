// What the graphics card runs: the shape of the land, the light, the sky, and what each thing is made of.
// The land is bent here and nowhere else. The game itself thinks in a straight line: x to the side, y up, z along the route.
// One valley with one of everything: the park, the crossing, the street, the field.
export const PLAIN = `uniform vec4 uZ, uLand; const float RUN = 19., STONE = 0.;
float bend(float z) { return uLand.z * (24. * sin(z * .0047 + uLand.w) + 6. * sin(z * .0118 + uLand.w * 2.)); }
float fall(float z) { return uLand.x * (1. - ss(10., uZ.x, z)) + uLand.y * (1. - ss(uZ.x, uZ.z, z)); }
float park(float z) { return 1. - ss(uZ.x - 60., uZ.x, z); }
float field(float z) { return ss(uZ.z + 6., uZ.w + 10., z); }
float street(float z) { return ss(uZ.y - 14., uZ.y, z) * (1. - ss(uZ.z, uZ.z + 14., z)); }
float land(vec2 p) { float k = park(p.y), far = ss(90., 420., abs(p.x)); return fall(p.y) + k * (2.4 * sin(p.x * .047 + 1.) * sin(p.y * .036) + 1.1 * sin(p.x * .11) * sin(p.y * .087 + 2.) + min(p.x * p.x * .006, 13.)) + field(p.y) * .5 * sin(p.x * .021) * sin(p.y * .017) + (1. - street(p.y)) * (1. - k) * far * 3.; }
float lane(vec2 p) { return p.x; }
float trail(float z) { return 7. * sin(z * .021) + 5.; }
float crossing(float z) { return ss(uZ.x - 8., uZ.x - 4., z) * (1. - ss(uZ.y - 9., uZ.y - 5., z)); }
float middle(float z) { return z - .5 * (uZ.x + uZ.y) + 6.; }
float bars(float z) { return step(uZ.w + 30., z) * step(z, uZ.w + 62.); }
float canal(float z) { return 0.; }
float anchor(float z) { return 0.; }
float rise(float z, float luck) { return 1.; }`;
// The land that never ends. It comes in legs: park, street or field. Every leg starts as one way and parts into three, side by side.
// A leg is: where it starts, how high, which kind (10 more: it does not part, 100 more: water instead of a road), and where its middle lies. Twin of Trail in trail.js.
export const LONG = `uniform vec4 uLegs[4], uWays; uniform vec2 uLand; uniform float uFront; const float RUN = 8., STONE = 1., WIDE = 36.4;
float bend(float z) { return uLand.x * (24. * sin(z * .0047 + uLand.y) + 6. * sin(z * .0118 + uLand.y * 2.)); }
vec4 legAt(float z) { vec4 l = uLegs[0]; for (int i = 1; i < 4; i++) if (z >= uLegs[i].x) l = uLegs[i]; return l; }
float fall(float z) { vec4 l = legAt(z); float k = mod(l.z, 10.); return l.y - (k < .5 ? .085 : k < 1.5 ? .035 : .022) * (z - l.x); }
float apart(float z) { vec4 l = legAt(z); return mod(l.z, 100.) > 9.5 ? 0. : WIDE * ss(8., 136., z - l.x); }
float kind(float z, float k) { float s = 0.; for (int i = 0; i < 4; i++) if (abs(mod(uLegs[i].z, 10.) - k) < .5) s += ss(uLegs[i].x - 12., uLegs[i].x + 8., z) * (i < 3 ? 1. - ss(uLegs[i + 1].x - 12., uLegs[i + 1].x + 8., z) : 1.); return min(s, 1.); }
float canal(float z) { float s = 0.; for (int i = 0; i < 4; i++) if (uLegs[i].z > 99.) s += ss(uLegs[i].x + 3., uLegs[i].x + 11., z) * (i < 3 ? 1. - ss(uLegs[i + 1].x - 14., uLegs[i + 1].x - 6., z) : 1.); return s; }
// The fine part of the net lies along the way that is flown.
float anchor(float z) { vec4 l = legAt(z); float w = uWays.x; for (int i = 1; i < 4; i++) if (z >= uLegs[i].x) w = uWays[i]; return l.w + w * apart(z); }
float park(float z) { return kind(z, 0.); }
float street(float z) { return kind(z, 1.); }
float field(float z) { return kind(z, 2.); }
float lane(vec2 p) { vec4 l = legAt(p.y); float x = p.x - l.w, s = mod(l.z, 100.) > 9.5 ? 0. : WIDE * ss(8., 136., p.y - l.x); return s < .5 ? x : x - s * clamp(floor(x / s + .5), -1., 1.); }
float land(vec2 p) { vec4 l = legAt(p.y); float x = lane(p), far = ss(90., 420., abs(p.x - l.w)), k = park(p.y); return fall(p.y) - canal(p.y) * 2.2 * (1. - ss(5.7, 6.7, abs(x))) + k * (2.2 * cos(x * .1) * sin(p.y * .052) + 1.1 * cos(x * .23) * sin(p.y * .087 + 2.) + min(x * x * .008, 13.)) + field(p.y) * .5 * cos(x * .08) * sin(p.y * .021) + (1. - street(p.y)) * (1. - k) * far * 3.; }
float trail(float z) { return 2.4 * sin(z * .05) + 1.1 * sin(z * .021 + 1.); }
float crossing(float z) { vec4 l = legAt(z); return abs(l.z - 1.) < .5 ? 1. - ss(24., 26., apart(z)) : 0.; }
float middle(float z) { return 9.; }
float bars(float z) { return 0.; }
float rise(float z, float luck) { float t = clamp((uFront - z) / 34. - luck * .7, 0., 1.); return t * t * (3. - 2. * t) + .16 * sin(t * 3.1416) * t; }`;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
uniform mat4 uVP, uSM; uniform vec3 uBird, uCam, uRight, uUp, uSun, uSunL, uAmbS, uAmbG, uHor, uGlow, uMid, uTop; uniform float uTime, uFog, uMist, uLit, uWet, uSnow, uCloud, uSmall; uniform sampler2D uNoise;
float ss(float a, float b, float x) { x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return textureLod(uNoise, (i + f + .5) / 256., 0.).r; }
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.3; a *= .5; } return s; }
${PLAIN}`;
const AIR = `
vec3 haze(vec3 d) { float s = max(dot(d, uSun), 0.); return mix(uHor, uGlow, pow(s, 3.) * .8); }
vec3 heaven(vec3 d) { float y = max(d.y, 0.), s = max(dot(d, uSun), 0.); vec3 c = mix(haze(d), uMid, 1. - exp(-y * 5.5)); c = mix(c, uTop, 1. - exp(-y * 1.9)); return c + uSunL * (pow(s, 1800.) * 9. + pow(s, 90.) * .12 + pow(s, 10.) * .07); }
vec3 air(vec3 c, vec3 w, float most) { vec3 v = w - uCam; float d = length(v), f = 1. - exp(-pow(d * uFog, 1.25) * (1. + uMist * exp(-max(w.y - fall(w.z), 0.) * .11))); return mix(c, haze(v / d), min(f, most)); }`;
const SHADE = `
uniform sampler2DShadow uShadow;
float shade(vec3 w, float nl) { vec4 q = uSM * vec4(w, 1.); vec3 c = q.xyz * .5 + .5; vec2 e = abs(c.xy - .5); float edge = ss(.5, .42, max(e.x, e.y)); if (edge <= 0. || c.z > 1.) return 1.; c.z -= .0009 + .0016 * (1. - clamp(nl, 0., 1.)); float s = 0.; for (int i = 0; i < 9; i++) { vec2 o = vec2(float(i % 3) - 1., float(i / 3) - 1.); s += texture(uShadow, vec3(c.xy + o * 1.7 * uSmall, c.z)) * (2. - abs(o.x)) * (2. - abs(o.y)); } return mix(1., s / 16., edge); }
float clouds(vec2 p) { return mix(1., ss(.36, .58, fbm(p * .008 + uTime * .012)), uCloud); }
vec3 lit(vec3 c, vec3 n, vec3 w, float thin) { float nl = dot(n, uSun), s = shade(w, abs(nl)) * clouds(w.xz), back = pow(max(dot(normalize(w - uCam), uSun), 0.), 4.); return c * (mix(uAmbG, uAmbS, n.y * .5 + .5) + uSunL * s * (max(nl, 0.) + thin * (.28 * max(-nl, 0.) + .5 * back))); }`;

// How a copy is put in its place, and how it moves: 1 walks, 2 flutters, 3 sways, 4 rolls along, 5 runs across, 6 bobs in the wind.
const PLACE = `
layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; layout(location = 2) in vec3 aCol; layout(location = 3) in vec2 aAux; layout(location = 4) in vec4 iPos; layout(location = 5) in vec4 iScl; layout(location = 6) in vec4 iCol;
vec3 turn(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
vec3 put(vec3 p, out vec3 at) {
  // Behind the point stands the moment when the crow will pass: then each is exactly where it was put, before that still on its way there.
  int k = int(iCol.a + .0001); float luck = iScl.w * 40., gone = uTime - fract(iCol.a) * 4096.;
  if (k == 1) { float a = uTime * (5.5 + iScl.w * 2.) + luck; p.z += sin(a) * aAux.x * .34; p.y += abs(cos(a)) * .045; }
  if (k == 2 || k == 6) { p.y += sin(uTime * 2.2 + p.z * 1.6 + luck) * .22 * abs(p.z); p.x += sin(uTime * 1.7 + p.z + luck) * .2 * abs(p.z); }
  // 7 rides fast to and fro along the way, 8 goes to and fro on two lanes, as fast as its luck (walks under .2, runs, rolls over .8), 9 slides down and starts again at the top, 10 stands on uneven ground and sways.
  // A house carries a 9 for its blind wall, so 9 counts only for small things. For 7 a corner number over 0 is a kite, which flies ahead; one under 0 is a sail, which swings over when the ride turns round.
  bool near = k > 6 && k < 11 && iScl.y < 5.; float far = 0., aside = 0., ahead = 1., face = 0.;
  if (near && (k == 7 || k == 8)) {
    float l = iScl.w, R = k == 7 ? 33. : 9. + 21. * l, f = uTime * (k == 7 ? 7.5 + 3. * l : 1. + 3.8 * l) * 1.5708 / R + luck * 7., s = .985 * sin(f); far = asin(s) / 1.3974 * R; ahead = .985 * cos(f) / sqrt(1. - s * s);
    if (k == 7) { if (aAux.x < 0.) p.z *= ahead; else p.z += aAux.x * 4. * ahead; p.y += max(aAux.x, 0.) * (sin(uTime * .9 + luck) * .5 + 1.6 * (1. - ahead * ahead)); }
    else { float a = uTime * (l > .8 ? 3.6 : 5.6 + 9. * l) + luck; p.z += sin(a) * aAux.x * (.3 + .3 * min(l, .6)); p.y += l > .8 ? 0. : abs(cos(a)) * (.04 + .07 * l); aside = (.4 + .5 * l) * ahead; face = (ahead - 1.) * 1.5708 * (s > 0. ? 1. : -1.); }
  }
  if (near && k == 9) { far = mod(uTime * (3.6 + 2.4 * iScl.w) + luck * 9., 46.) - 23.; p *= ss(0., 2.5, 23. - abs(far)); }
  // End of the first part.
  p = turn(p * iScl.xyz * vec3(1., rise(iPos.z, iScl.w), 1.), iPos.w); at = iPos.xyz;
  if (k == 1) at += turn(vec3(0., 0., 1.), iPos.w) * gone * (.8 + iScl.w * .7);
  if (k == 4) at += turn(vec3(0., 0., 1.), iPos.w) * gone * (3.5 + iScl.w * 3.);
  if (k == 5) at.x += mod(uTime * 13. + luck * 9., 230.) - 115.;
  if (k == 6) at += vec3(sin(uTime * .5 + luck) * 5., sin(uTime * .8 + luck * 2.) * 2.4, cos(uTime * .4 + luck) * 3.);
  if (k == 12) { at += turn(vec3(0., 0., 1.), iPos.w) * gone * .7; at.y += sin(uTime * 1.1 + luck) * .05; p.y += p.x * sin(uTime * .9 + luck) * .04; }
  if (k == 1 || k == 4) at.y += land(at.xz) - land(iPos.xz); if (k == 12) at.y += land(vec2(iPos.x, at.z)) - land(iPos.xz);
  // Birds on the ground fly up when the crow comes, each its own way.
  if (k == 11) { float t = clamp((uBird.z - at.z + 30. + iScl.w * 8.) / 46., 0., 1.), e = t * t; at += vec3(sin(luck) * 17. * e, (7. + 9. * iScl.w) * e, (6. + 14. * cos(luck * 1.7)) * e); p.y += abs(p.x) * sin(uTime * 24. + luck) * 1.3 * step(.001, t); }
  // A tree between the eye and the crow sinks into the ground, or it would cover the way.
  if (k == 3) p *= ss(5., 9., length(iPos.xz - uCam.xz));
  if (k == 3) { float w = aAux.x * (sin(uTime * 1.3 + at.x * .2 + at.z * .13) + .5 * sin(uTime * 2.9 + at.z)); p.x += w * .12; p.z += w * .07; }
  // These keep to the ground wherever they go.
  if (near) {
    if (k == 8) p = turn(p, face); if (k == 10) { float w = max(aAux.x, 0.) * (sin(uTime * 1.3 + luck) + .5 * sin(uTime * 2.9 + luck)); p.x += w * .12; p.z += w * .07; }
    at += turn(vec3(aside, 0., far), iPos.w); at.y += land(at.xz + (k == 10 ? p.xz : vec2(0.))) - land(iPos.xz);
  }
  // End of 7 to 10.
  return p;
}`;

export const THING = {
  vs: `${HEAD}${PLACE}
out vec3 vW, vN, vC; out vec2 vA;
void main() { vec3 at, p = put(aPos, at) + at; vC = mix(aCol, aCol * iCol.rgb, aAux.y > 5. ? 0. : clamp(aAux.y, 0., 1.)); vA = aAux; if (aAux.y > 5.) vC = mix(vec3(.85, .82, .76), iCol.rgb, step(0., sin(aAux.x * 6.2832))); vN = turn(aNor / iScl.xyz, iPos.w); p.x += bend(p.z); vW = p; gl_Position = uVP * vec4(p, 1.); }`,
  fs: `${HEAD}${AIR}${SHADE}
in vec3 vW, vN, vC; in vec2 vA; uniform float uFar; out vec4 o;
// Nothing between the eye and the crow is drawn: a branch there would cover the way.
void main() { if (length(vW - uCam) < 5.5) discard; vec3 n = normalize(vN), c = mix(vC, vec3(.72, .77, .85), uSnow * ss(.55, .8, n.y) * .9); c = lit(c, n, vW, vA.y > 5. ? .8 : 0.); if (vA.x < -5.) c = vC * mix(.5, 5., uLit); o = vec4(air(c, vW, uFar), 1.); }`,
};
// Leaves are small cards that always face the eye, and take their light from the crown as a whole. In front of the eye they shrink away one by one, so that no tree hides the crow.
export const LEAF = {
  vs: `${HEAD}${PLACE}
out vec3 vW, vN, vC; out vec2 vU;
void main() { float a = aCol.b * 6.283 + sin(uTime * 1.6 + aCol.b * 30. + iPos.x) * .12, up = rise(iPos.z, iScl.w), s = aCol.g * iScl.y * up; vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * aAux; vec3 p = turn(aPos * iScl.xyz * up, iPos.w) + iPos.xyz; float near = mix(5., 14., fract(aCol.b * 7.)); s *= ss(near, near + 2.5, length(p + vec3(bend(p.z), 0., 0.) - uCam)); float w = aPos.y * .02 * (sin(uTime * 1.3 + iPos.x * .2 + iPos.z * .13) + .5 * sin(uTime * 2.9 + iPos.z)); p.x += w; p.z += w * .6; p += (uRight * q.x + uUp * q.y) * s; vN = normalize(turn(aNor, iPos.w)); vU = aAux * .5 + .5; vC = iCol.rgb * (.55 + .75 * aCol.r); p.x += bend(p.z); vW = p; gl_Position = uVP * vec4(p, 1.); }`,
  fs: `${HEAD}${AIR}${SHADE}
in vec3 vW, vN, vC; in vec2 vU; uniform sampler2D uLeaf; out vec4 o;
void main() { float a = texture(uLeaf, vU).a; a = (a - .42) / max(fwidth(a), .02) + .5; if (a < .1) discard; vec3 n = normalize(vN); o = vec4(air(lit(mix(vC, vec3(.8, .84, .9), uSnow * ss(-.1, .5, n.y)), n, vW, 1.5), vW, 1.), clamp(a, 0., 1.)); }`,
};
export const DARK = {
  vs: THING.vs, fs: `${HEAD} in vec3 vW, vN, vC; in vec2 vA; void main() {}`,
};
export const DARKLEAF = { vs: LEAF.vs, fs: `${HEAD} in vec3 vW, vN, vC; in vec2 vU; uniform sampler2D uLeaf; void main() { if (texture(uLeaf, vU).a < .4) discard; }` };

export const GROUND = {
  vs: `${HEAD}
layout(location = 0) in vec3 aPos; out vec3 vW, vN; out float vX;
void main() { vec2 p = vec2(aPos.x, floor(uCam.z / 4.) * 4. + aPos.z); p.x += anchor(p.y);
  // The nearest corner goes to the foot and to the top of the wall, so that the water has a straight edge.
  if (canal(p.y) > 0.) { float q = lane(p), a = abs(q), to = abs(a - 5.7) < .42 ? 5.7 : abs(a - 6.7) < .42 ? 6.7 : a; p.x += (to - a) * sign(q); } float e = .8, y = land(p); vN = normalize(vec3(land(p - vec2(e, 0.)) - land(p + vec2(e, 0.)), 2. * e, land(p - vec2(0., e)) - land(p + vec2(0., e)))); vX = p.x; vW = vec3(p.x + bend(p.y), y, p.y); gl_Position = uVP * vec4(vW, 1.); }`,
  fs: `${HEAD}${AIR}${SHADE}
in vec3 vW, vN; in float vX; out vec4 o;
// How fast a pattern changes is measured where it does not jump.
float bar(float a, float b, float x) { float w = min(fwidth(x), fwidth(vX) + fwidth(vW.z)) + .001; return smoothstep(a - w, a + w, x) * (1. - smoothstep(b - w, b + w, x)); }
void main() {
  vec2 p = vec2(vX, vW.z); float d = length(vW - uCam), near = 1. - ss(30., 150., d), n = fbm(p * .06), m = fbm(p * .9), lx = lane(p), x = abs(lx), kp = park(p.y), kf = field(p.y), ks = street(p.y);
  vec3 grass = mix(vec3(.075, .13, .028), vec3(.2, .23, .055), n) * (.7 + .6 * m), sand = vec3(.27, .2, .115) * (.8 + .4 * m), meadow = mix(vec3(.2, .2, .06), vec3(.42, .33, .12), n * 1.1) * (.75 + .5 * m);
  float way = abs(lx - trail(p.y)); vec3 c = mix(grass, mix(grass, vec3(.23, .13, .05), .5), ss(.45, .7, fbm(p * .15 + 9.)));
  c = mix(c, sand, (1. - ss(.9, 2., way + m * .8)) * .85 * kp); c = mix(c, meadow, kf);
  // The runway: grey slabs, a dashed middle line, bright edges, and the bars where it begins.
  float run = 1. - smoothstep(RUN, RUN + .4, x), slab = max(bar(.0, .05, fract(lx / 7.5)), bar(.0, .05, fract(p.y / 7.5))); vec3 tar = vec3(.17, .165, .16) * (.8 + .35 * fbm(p * .3)) * (1. - .3 * slab * near); tar = mix(tar, vec3(.09), .5 * ss(.55, .7, fbm(vec2(lx * .5, p.y * .03))));
  float paint = bar(-.13, .13, lx) * step(.6, fract(p.y / 30.)) + bar(RUN - 1.7, RUN - 1.52, x) + .6 * bars(p.y) * step(x, 16.) * step(.72, fract(x / 3.4)); tar = mix(tar, vec3(.5, .485, .45), clamp(paint, 0., 1.) * (.2 + .7 * m));
  tar = mix(tar, meadow, .7 * ss(.66, .74, fbm(p * .5 + 40.))); c = mix(c, tar, run * kf);
  // The road that crosses between the park and the houses, and the street: a road, a bicycle lane, a kerb, and slabs of granite between small stones.
  float cross = crossing(p.y); vec3 road = vec3(.075, .077, .082) * (.8 + .5 * fbm(p * .7)); road = mix(road, vec3(.12), .5 * bar(-.2, .2, abs(fbm(p * .12) - .5) * 10.) * near);
  c = mix(c, mix(road, vec3(.7), bar(-.12, .12, middle(p.y)) * step(.5, fract(vX / 6.))), cross * (1. - kf));
  vec3 lane = mix(road, vec3(.7), bar(-.08, .08, lx) * step(.55, fract(p.y / 7.)) + bar(5.02, 5.14, x) * .8); lane = mix(lane, vec3(.26, .07, .05) * (.8 + .4 * m), bar(5.2, 6.6, x)); lane = mix(lane, vec3(.36, .35, .33), bar(6.8, 7.02, x));
  vec2 g = vec2(x - 7.02, p.y); float big = bar(1.5, 3.7, g.x), joint = max(bar(0., .035, fract(g.y / 1.1)), bar(0., .05, fract(g.x / 1.1 + .6))), tiny = .75 + .5 * noise(g * 9.); vec3 walk = mix(vec3(.2, .195, .185) * tiny, vec3(.33, .32, .3) * (1. - .55 * joint * near) * (.85 + .3 * noise(floor(g / 1.1) * 7.)), big); lane = mix(lane, walk, step(7.02, x)); float ca = canal(p.y); lane = mix(lane, walk, ca * step(6.6, x)); lane = mix(lane, vec3(.3, .28, .25) * (.7 + .5 * noise(vec2(p.y * .9, vW.y * 5.))) * (1. - .4 * bar(.0, .06, fract(p.y / 1.3))), ca * step(5.6, x) * (1. - step(6.75, x))); lane *= .88 + .24 * n; c = mix(c, lane, ks * step(x, 60.)); float wet = ca * (1. - smoothstep(5.75, 5.95, x));
  c = mix(c, vec3(.78, .83, .92) * (.92 + .1 * m), uSnow * (1. - wet) * clamp(.94 - (1. - ss(2., 6.5, x + m * 3.)) * ks * .75 - run * kf * (.3 + .45 * ss(.4, .6, m)), 0., 1.));
  float close = 1. - ss(6., 34., d), grain = noise(p * 13.) * .6 + noise(p * 31.) * .4; c *= 1. + (grain - .5) * .5 * close * (1. - uSnow * .8); vec3 nn = normalize(vN + (vec3(m - .5, 0., noise(p * 2.3) - .5) * .35 + vec3(noise(p * 9.) - .5, 0., noise(p * 9. + 50.) - .5) * .3 * close) * clamp(uSun.y * 1.6, .16, 1.) * near * (1. - ks)); vec3 l = lit(c, nn, vW, 0.);
  // After rain the hard ground is a mirror in places.
  float pool = uWet * max(ks, max(run * kf, cross)) * ss(.4, .56, fbm(p * .13 + 3.)); if (pool > 0.) { vec3 v = normalize(vW - uCam), r = reflect(v, normalize(vec3((noise(p * 3. + uTime) - .5) * .03, 1., (noise(p * 3. - uTime) - .5) * .03))); l = mix(l * .7, heaven(vec3(r.x, abs(r.y), r.z)), pool * (.15 + .85 * pow(1. - max(-v.y, 0.), 4.))); }
  // The canal: dark green, with the sky in it, broken by small waves, and the sun as a row of sparks.
  if (wet > .001) { vec3 v = normalize(vW - uCam); vec2 q = vec2(vX, p.y), bow = vec2(0.); float warp = noise(q * .35 + uTime * .12) * 7. + noise(q * 1.3 - uTime * .2) * 2.2; for (int i = 0; i < 5; i++) { float a = float(i) * 1.9 + .6, k = 1.1 + float(i) * 1.25; vec2 w = vec2(cos(a), sin(a) * 1.5); bow += w * cos(dot(q, w) * k + uTime * (1.1 + k * .35) + warp * (.5 + .2 * float(i))) * .055 / (1. + float(i) * .35) * ss(30. + 260. / k, 10., d); } vec3 up = normalize(vec3(bow.x, 1., bow.y)), r = reflect(v, up); r.y = abs(r.y) + .02; float f = .1 + .9 * pow(1. - max(dot(-v, up), 0.), 3.2), s = shade(vW, .5); vec3 deep = vec3(.016, .042, .032) * (uAmbS * 1.3 + uSunL * .22 * s), side = mix(heaven(r), uAmbS * vec3(.24, .19, .15), ss(2.2, 5.8, x) * ss(.75, .2, r.y) * .8); l = mix(l, mix(deep, side, f) + uSunL * pow(max(dot(r, uSun), 0.), 220.) * 3. * s, wet); }
  o = vec4(air(l, vW, 1.), 1.); }`,
};

// A house: a shop below, four floors of tall windows, bands of stucco, a tiled roof.
export const HOUSE = {
  vs: `${HEAD}${PLACE}
out vec3 vW, vN, vC; out vec2 vA, vM; out float vH, vS, vBlind;
void main() { vec3 at, p = put(aPos, at) + at; vec3 s = aPos * iScl.xyz; vM = vec2(abs(aNor.x) > .5 ? s.z + .5 * iScl.z : s.x + .5 * iScl.x, s.y); vN = turn(aNor, iPos.w); vC = iCol.rgb; vA = aAux; vH = iScl.y; vS = iScl.w; vBlind = iCol.a * abs(aNor.z); p.x += bend(p.z); vW = p; gl_Position = uVP * vec4(p, 1.); }`,
  fs: `${HEAD}${AIR}${SHADE}
in vec3 vW, vN, vC; in vec2 vA, vM; in float vH, vS, vBlind; out vec4 o;
float bar(float a, float b, float x) { float w = min(fwidth(x), fwidth(vM.x) + fwidth(vM.y)) + .001; return smoothstep(a - w, a + w, x) * (1. - smoothstep(b - w, b + w, x)); }
float die(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23)) + vS * 91.) * 43758.5); }
void main() {
  vec3 n = normalize(vN), c = vC, glow = vec3(0.), v = normalize(vW - uCam); float shine = 0., d = length(vW - uCam), top = vH;
  if (vA.x > .5) { c = mix(vec3(.3, .09, .045), vec3(.16, .15, .15), step(.6, vS)) * (.75 + .5 * noise(vec2(vM.x * 3., vW.y * 5.))); }
  // Where a house once stood next door there is a blind wall, as all over Berlin.
  else if (vBlind > 8.) c = mix(c, vec3(.3, .24, .2), .45) * (.6 + .5 * fbm(vM * .22 + vS * 40.));
  else if (abs(n.y) < .5) {
    float y = vM.y, wide = 2.7, u = fract(vM.x / wide) - .5, cu = floor(vM.x / wide), fy = (y - 4.5) / 3.75, f = floor(fy), h = fract(fy) * 3.75; u *= wide;
    c *= .82 + .22 * fbm(vM * .35 + vS * 50.); c *= .75 + .25 * ss(0., 9., y);
    if (y > 4.5 && y < top - 1.1) {
      float win = bar(-.6, .6, u) * bar(.75, 2.95, h), frame = win * (1. - bar(-.5, .5, u) * bar(.87, 2.83, h) * (1. - bar(-.05, .05, u)) * (1. - bar(2.1, 2.2, h))), trim = bar(-.85, .85, u) * bar(3.05, 3.3, h) + bar(-.78, .78, u) * bar(.55, .72, h) + (bar(-.8, -.62, u) + bar(.62, .8, u)) * bar(.72, 3.05, h) * .5;
      c = mix(c, min(c * 1.45 + .05, vec3(.85)), clamp(trim, 0., 1.)); c *= 1. - .35 * bar(-.9, .9, u) * bar(2.95, 3.05, h); c = mix(c, c * 1.3, bar(0., .22, h));
      float who = die(vec2(cu, f)); vec3 glass = mix(vec3(.02, .028, .035), vec3(.3, .27, .22) * who, step(.62, who) * .5 * step(h, 1.4 + who)); float on = step(who, uLit * .62); glow = mix(vec3(2.2, 1.15, .42), vec3(1.6, 1.3, .8), die(vec2(f, cu + 3.))) * on * (.45 + .4 * die(vec2(cu, f + 9.))) * win * (1. - frame);
      c = mix(c, glass, win * (1. - frame)); c = mix(c, vec3(.62, .6, .56), frame); shine = win * (1. - frame) * (1. - on * .6);
    } else if (y >= top - 1.1) { c = min(c * 1.35, vec3(.8)) * (1. - .3 * bar(top - 1.1, top - .95, y)) * (.8 + .2 * step(.4, fract(vM.x * 1.6))); }
    else { float w5 = 5.4, q = (fract(vM.x / w5) - .5) * w5, id = floor(vM.x / w5), k = die(vec2(id, 77.)); vec3 sign = k < .2 ? vec3(.55, .09, .04) : k < .4 ? vec3(.05, .16, .26) : k < .6 ? vec3(.62, .4, .06) : k < .8 ? vec3(.05, .2, .1) : vec3(.6, .58, .54); float pane = bar(-2.2, 2.2, q) * bar(.45, 3.05, y), door = bar(1.05, 2.1, q); c *= .7; c = mix(c, sign, bar(-2.4, 2.4, q) * bar(3.2, 3.95, y)); vec3 g = mix(vec3(.03, .035, .04), vec3(.25, .18, .1), noise(vec2(vM.x * 2., y * 3.)) * .7); c = mix(c, g, pane * (1. - bar(-.06, .06, q + .5))); c = mix(c, vec3(.08, .05, .035), door * bar(0., .5, y)); shine = pane * .7; glow = vec3(2.4, 1.5, .7) * pane * uLit * (.35 + .5 * noise(vec2(vM.x * 1.4 + vS * 9., y * 1.7)));
      float paint = ss(.6, .72, fbm(vec2(vM.x * .45 + vS * 30., y * .8))) * step(y, 2.6) * (1. - pane) * step(.35, vS); c = mix(c, .5 + .45 * cos(6.28 * (vS * 3. + vec3(0., .33, .67) + fbm(vM * 1.1))), paint * .55); }
  } else c = vec3(.15, .14, .135);
  c = mix(c, vec3(.78, .83, .92), uSnow * max(ss(.35, .7, n.y), 0.)); vec3 l = lit(c, n, vW, 0.);
  if (shine > 0.) { vec3 r = reflect(v, n); l += heaven(vec3(r.x, abs(r.y), r.z)) * shine * (.1 + .6 * pow(1. - abs(dot(v, n)), 3.)); }
  o = vec4(air(l + glow, vW, 1.), 1.); }`,
};

// Grass needs no list. Every blade finds its own place around the eye, and stays there while the eye moves on.
export const GRASS = {
  vs: `${HEAD}
layout(location = 0) in vec3 aPos; out vec3 vW, vC; out float vT;
void main() {
  float id = float(gl_InstanceID); vec4 r = textureLod(uNoise, vec2(fract(id * .0009765625 * .25), floor(id / 1024.) * .0041 + fract(id * .37)), 0.); vec2 h = fract(vec2(id * .7548777, id * .5698403) + r.xy * .013), size = vec2(64., 78.), mid = vec2(uBird.x, uCam.z + 34.), p = h * size + size * floor((mid - h * size) / size + .5);
  float x = lane(p), kp = park(p.y), kf = field(p.y), tall = kf * (.35 + .75 * fbm(p * .07)) * smoothstep(RUN + .6, RUN + 3., abs(x)) + kp * .4 * smoothstep(1.9, 3., abs(x - trail(p.y))); vec2 e = (p - mid) / size; tall *= (1. - ss(.36, .5, max(abs(e.x), e.y))) * ss(-.5, -.47, e.y) * (.6 + .8 * r.z) * (1. - .55 * uSnow);
  float t = aPos.y, a = r.w * 6.283 + id, wind = noise(p * .08 + vec2(uTime * .9, uTime * .5)) - .35; vec2 lean = vec2(.5, .35) * wind + .18 * vec2(cos(a), sin(a)), away = p - uBird.xz; float push = exp(-dot(away, away) * .05) * exp(-max(uBird.y - land(p), 0.) * .28); lean += normalize(away + .001) * push * 1.6;
  vec3 w = vec3(p.x, land(p), p.y); w.xz += (vec2(cos(a), sin(a)) * aPos.x * .05 * (1. + kf) + lean * t * t) * (tall > 0. ? 1. : 0.) * vec2(1.); w.y += t * tall * (1. - .3 * dot(lean, lean)); w.x += bend(w.z);
  vC = mix(mix(vec3(.05, .1, .02), vec3(.15, .15, .045), kf), mix(vec3(.22, .3, .07), mix(vec3(.62, .5, .2), vec3(.4, .42, .14), r.x), kf), t); vC = mix(vC, vec3(.8, .84, .9), uSnow * (.35 + .6 * t)); vT = t; vW = w; gl_Position = uVP * vec4(tall > .03 ? w : vec3(0., -999., 0.), 1.); }`,
  fs: `${HEAD}${AIR}${SHADE}
in vec3 vW, vC; in float vT; out vec4 o;
void main() { o = vec4(air(lit(vC * (.72 + .4 * vT), vec3(0., .92, 0.) + uSun * .12, vW, 1.1 * vT), vW, 1.), 1.); }`,
};

const FULL = `#version 300 es
precision highp float; out vec2 vU; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vU = p; gl_Position = vec4(p * 2. - 1., .99999, 1.); }`;
export const SKY = {
  vs: FULL, fs: `${HEAD}${AIR}
in vec2 vU; uniform vec3 uAhead; uniform vec2 uLens; uniform vec4 uCover; uniform float uStars, uBow; uniform vec3 uCloudHi, uCloudLo; out vec4 o;
float puff(vec2 q) { return fbm(q) * .72 + fbm(q * 3.1 + 5.) * .28; }
void main() {
  vec2 q = (vU * 2. - 1.) * uLens; vec3 d = normalize(uAhead + uRight * q.x + uUp * q.y), c = heaven(d); float s = max(dot(d, uSun), 0.);
  if (d.y > 0.) {
    if (uStars > 0.) { vec2 g = d.xz / (d.y + .25) * 90.; vec2 i = floor(g); float r = noise(i * 1.7 + .5); c += uStars * step(.93, r) * ss(.32, 0., length(fract(g) - .5)) * (.4 + .6 * sin(uTime * 2. + r * 90.)) * ss(.05, .4, d.y) * .9; }
    // High thin cloud first, then the heaps below it. The side that looks at the sun is bright.
    vec2 hi = d.xz / (d.y + .16); float thin = ss(.42, .85, fbm(vec2(hi.x * 1.1 + hi.y * .5, hi.y * 3.2) + uTime * .004)) * ss(0., .2, d.y); c = mix(c, uCloudHi, thin * uCover.y);
    vec2 lo = d.xz / (d.y + .09) * uCover.z + uTime * .012; float a = puff(lo), b = puff(lo + normalize(uSun.xz + .001) * .22), k = ss(1. - uCover.x, 1.16 - uCover.x, a) * ss(.0, .13, d.y); vec3 body = mix(uCloudLo, uCloudHi, clamp(.55 + (a - b) * 3.4, 0., 1.)); body += uSunL * pow(s, 6.) * .28 * (1. - k * .6); c = mix(c, mix(body, haze(d), exp(-d.y * 9.)), k * uCover.w);
    if (uBow > 0.) { float a2 = acos(clamp(dot(d, -uSun), -1., 1.)) * 57.3, t = (a2 - 39.5) / 3.; if (t > 0. && t < 1.) c += uBow * sin(t * 3.1416) * max(vec3(0.), .5 + .5 * cos(6.283 * (t * .82 + vec3(.0, .33, .67)) + 3.1)) * ss(.0, .12, d.y); }
  } else c = haze(d);
  o = vec4(c, 1.); }`,
};

// The crow. The number on each corner says how far out on the wing it is, and the wing bends there: the arm first, the hand a little later.
export const CROW = {
  vs: `${HEAD}
layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; layout(location = 2) in vec3 aCol; layout(location = 3) in vec2 aAux; uniform mat3 uTurn; uniform vec3 uAt; uniform float uSize; uniform vec4 uWing; out vec3 vW, vN, vC;
void main() {
  vec3 p = aPos, n = aNor; float s = abs(aAux.x), side = sign(aAux.x);
  if (s > 0.) {
    float x = abs(p.x), arm = uWing.x, hand = uWing.y, el = .52, in1 = min(x, el), out1 = max(x - el, 0.), back = uWing.z; vec2 e = in1 * vec2(cos(arm), sin(arm)) + out1 * vec2(cos(hand), sin(hand)); float a = x < el ? arm : hand;
    p.z += in1 * back * .35 - out1 * back * 1.25; e.x *= 1. - back * .25; float tip = max(x - 1., 0.); e.y += tip * tip * (.42 - hand * .55); p = vec3(side * (e.x - p.y * sin(a)), e.y + p.y * cos(a), p.z); n = vec3(side * -sin(a) * n.y, cos(a) * n.y, n.z);
  } else if (aAux.y > .5) { p.x *= 1. + uWing.w * (.72 - p.z) * .0 + uWing.w * max(-p.z - .45, 0.) * 1.6; p.y += uWing.z * .1 * max(-p.z - .45, 0.); }
  vec3 w = uTurn * p * uSize + uAt; vN = uTurn * n; vC = aCol; w.x += bend(w.z); vW = w; gl_Position = uVP * vec4(w, 1.); }`,
  fs: `${HEAD}${AIR}${SHADE}
in vec3 vW, vN, vC; out vec4 o;
void main() { vec3 n = normalize(vN), v = normalize(uCam - vW); if (dot(n, v) < 0.) n = -n; float rim = pow(1. - max(dot(n, v), 0.), 3.); vec3 l = lit(vC, n, vW, .05); float dark = 1. - ss(.03, .12, vC.r); l += dark * (uAmbS * .1 * pow(1. - abs(dot(n, v)), 2.) + uMid * vec3(.012, .016, .034) * pow(1. - abs(dot(n, v)), 1.5) + uSunL * vec3(.03, .034, .05) * pow(max(dot(reflect(-uSun, n), v), 0.), 7.)); l += (haze(-v) * .1 + uSunL * .02) * rim * (1. - .7 * dark) + uSunL * pow(max(dot(reflect(-uSun, n), v), 0.), 24.) * .015; o = vec4(air(l, vW, 1.), 1.); }`,
};
export const DARKCROW = { vs: CROW.vs, fs: `${HEAD} in vec3 vW, vN, vC; void main() {}` };
export const RIBBON = {
  vs: `${HEAD} layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; layout(location = 2) in vec4 aCol; out vec3 vW, vN; out vec4 vC; void main() { vec3 w = aPos; w.x += bend(w.z); vW = w; vN = aNor; vC = aCol; gl_Position = uVP * vec4(w, 1.); }`,
  fs: `${HEAD}${AIR}${SHADE} in vec3 vW, vN; in vec4 vC; out vec4 o; void main() { vec3 n = normalize(vN); o = vec4(air(lit(vC.rgb, n, vW, 1.2) + vC.rgb * .22, vW, 1.), vC.a); }`,
};
// The stops: white rings with a dark edge, as on the map. They shine by themselves.
export const RING = {
  vs: `${HEAD} layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; layout(location = 3) in vec2 aAux; uniform vec4 uRing; uniform float uYaw; out vec3 vW, vN; out vec2 vA; void main() { vec3 p = aPos; if (aAux.x < 1.5) { vec2 r = normalize(p.xy + 1e-6), m = r * uRing.w; p = vec3(m + (p.xy - r) * min(1., uRing.w * .16 + .25), p.z * min(1., uRing.w * .16 + .25)); if (aAux.x < .5) p.xy = aPos.xy * uRing.w; } vec3 w = p + uRing.xyz; vA = vec2(aAux.x, length(aPos.xy)); vN = aNor; w.x += bend(w.z); vW = w; gl_Position = uVP * vec4(w, 1.); }`,
  fs: `${HEAD}${AIR} in vec3 vW, vN; in vec2 vA; uniform vec4 uTint; uniform float uPulse; out vec4 o; void main() { vec3 v = normalize(vW - uCam); if (vA.x < .5) { o = vec4(uTint.rgb * 1.3, uTint.a * (.02 + .16 * pow(vA.y, 6.) + .12 * uPulse * pow(vA.y, 3.))); return; } float f = abs(dot(normalize(vN), v)); vec3 c = mix(vec3(.012, .016, .024), uTint.rgb * (1.25 + uPulse), smoothstep(.52, .64, f)); o = vec4(mix(c, haze(v), .0), min(1., uTint.a * 1.6)); }`,
};
// A piece of a fog bank: a soft card that faces the eye. It gives way where it would cut the ground, and where the eye goes through it.
export const PUFF = {
  vs: `${HEAD}
layout(location = 0) in vec4 aAt; layout(location = 1) in vec4 aCard; out vec3 vW; out vec2 vU; out float vA, vK;
void main() { vec3 p = aAt.xyz + (uRight * aCard.x * 1.5 + uUp * aCard.y) * aAt.w; p.x += bend(aAt.z); vW = p; vU = aCard.xy; vA = aCard.z; vK = aCard.w; gl_Position = uVP * vec4(p, 1.); }`,
  fs: `${HEAD}${AIR}
in vec3 vW; in vec2 vU; in float vA, vK; out vec4 o;
void main() { float d = length(vW - uCam), r = length(vU), n = fbm(vU * 3.2 + vK * 37. + vec2(uTime * .05, uTime * -.03)), a = ss(1., .15, r + (n - .45) * .9) * vA * ss(2., 11., d) * ss(-.2, 3.2, vW.y - land(vec2(vW.x - bend(vW.z), vW.z))); vec3 v = (vW - uCam) / d; float s = pow(max(dot(v, uSun), 0.), 6.); vec3 c = haze(v) * (.82 + .3 * vU.y * .5 + .25 * n) + uSunL * (.05 + .16 * s) * ss(-.6, .9, vU.y + n); o = vec4(air(c, vW, 1.), a); }`,
};
export const DOTS = {
  vs: `${HEAD} layout(location = 0) in vec4 aPos; layout(location = 1) in vec4 aCol; uniform float uTall; out vec4 vC; void main() { vec3 w = aPos.xyz; w.x += bend(w.z); vC = aCol; gl_Position = uVP * vec4(w, 1.); gl_PointSize = clamp(aPos.w * uTall / gl_Position.w, 1.2, 90.); }`,
  fs: `#version 300 es
precision highp float; in vec4 vC; out vec4 o; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = vC.a < 0. ? pow(max(1. - d, 0.), 2.2) : 1. - smoothstep(.72, 1., d); if (a <= .004) discard; o = vec4(vC.rgb, abs(vC.a) * a); }`,
};

// Afterwards: what is brighter than white spills over, light falls in shafts between the leaves, and the whole is graded like a photograph.
export const PICK = { vs: FULL, fs: `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uPic; uniform vec2 uStep; out vec4 o; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture(uPic, vU + (vec2(float(i & 1), float(i >> 1)) - .5) * uStep).rgb, vec3(6.)); c *= .25; float l = max(c.r, max(c.g, c.b)); o = vec4(c * smoothstep(.75, 1.5, l), 1.); }` };
export const BLUR = { vs: FULL, fs: `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uPic; uniform vec2 uStep; out vec4 o; void main() { vec3 c = texture(uPic, vU).rgb * .2; c += (texture(uPic, vU + uStep * 1.4).rgb + texture(uPic, vU - uStep * 1.4).rgb) * .2; c += (texture(uPic, vU + uStep * 3.3).rgb + texture(uPic, vU - uStep * 3.3).rgb) * .13; c += (texture(uPic, vU + uStep * 5.6).rgb + texture(uPic, vU - uStep * 5.6).rgb) * .07; o = vec4(c, 1.); }` };
export const SHAFT = { vs: FULL, fs: `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uPic; uniform vec2 uFrom; uniform float uWide; out vec4 o; void main() { vec2 st = (uFrom - vU) * .034, p = vU + st * fract(sin(dot(gl_FragCoord.xy, vec2(12.9, 78.2))) * 43758.5); vec3 c = vec3(0.); float k = 1.; for (int i = 0; i < 24; i++) { vec2 a = (p - uFrom) * vec2(uWide, 1.); c += min(texture(uPic, p).rgb, vec3(1.6)) * k * exp(-dot(a, a) * 5.); k *= .945; p += st; } o = vec4(c / 24., 1.); }` };
export const LAST = { vs: FULL, fs: `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uPic, uBloom, uShafts; uniform vec4 uGrade; uniform vec3 uTone; uniform float uTime, uFlash, uWide; uniform vec2 uPix; out vec4 o;
vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() { vec2 q = vU - .5; vec3 c = texture(uPic, vU).rgb; c += texture(uBloom, vU).rgb * uGrade.x + texture(uShafts, vU).rgb * uGrade.y * uTone; c = film(c * uGrade.z); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, uGrade.w); c = pow(c, vec3(1. / 2.2)); c *= 1. - dot(q, q) * .42; c = mix(c, vec3(1.), uFlash); c += (fract(sin(dot(gl_FragCoord.xy + uTime * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * .018; o = vec4(c, 1.); }` };
