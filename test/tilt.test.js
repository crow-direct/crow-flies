// Steering by tilting a phone, with made-up phones.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/hands.js';
const { leanOf, NOD, SIDE, Tilt } = await import('../web/glide/tilt.js');
const near = (a, b, by = .6) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`), RAD = Math.PI / 180;

// The angles a browser gives for a phone whose top stands `up` degrees and that is then turned `right` like a steering wheel lying in the hand.
function held(up, right, turn = 0) {
  const u = up * RAD, r = right * RAD, t = -turn * RAD, X = -Math.sin(r), y = Math.sin(u) * Math.cos(r), z = Math.cos(u) * Math.cos(r), x = X * Math.cos(t) - y * Math.sin(t), Y = X * Math.sin(t) + y * Math.cos(t);
  return [Math.asin(Y) / RAD, Math.atan2(-x, z) / RAD];
}
const fly = (tilt, from, secs, pose, turn = 0) => { let at = from; for (let i = 0; i < secs * 60; i++) { const [b, g] = pose(i / 60); tilt.feed(b, g, turn, (at += 1000 / 60)); } return at; };

test('leaning is told the same however steeply the phone is held, also upright, where the angles of the browser jump', () => { for (const up of [5, 30, 60, 85, 90, 100]) for (const right of [-25, 0, 10, 25]) { const [x, y] = leanOf(...held(up, right)); near(x, right); near(y, up); } });
test('sideways, both ways round, right is still right and up is still up', () => { for (const turn of [90, 270, -90]) for (const up of [30, 60]) for (const right of [-20, 0, 20]) { const [x, y] = leanOf(...held(up, right, turn), turn); near(x, right); near(y, up); } });
test('straight ahead is however the phone is held at take-off', () => { for (const up of [20, 50, 80]) { const t = new Tilt(); let at = fly(t, 0, 2, () => held(up, 4)); t.waiting = false; near(t.x, 0, .02); near(t.y, 0, .02); at = fly(t, at, 1, () => held(up, 4 + SIDE)); assert.ok(t.x > .9 && Math.abs(t.y) < .15, `${t.x} ${t.y}`); at = fly(t, at, 1, () => held(up + NOD, 4)); assert.ok(t.y > .9 && Math.abs(t.x) < .1, `${t.x} ${t.y}`); fly(t, at, 1, () => held(up, 4 - SIDE)); assert.ok(t.x < -.9); } });
test('a hand that only shakes a little does not steer', () => { const t = new Tilt(); let k = 0; let at = fly(t, 0, 1, () => held(45, 0)); t.waiting = false; let most = 0; for (let i = 0; i < 300; i++) { k = (k * 16807 + 11) % 2147483647; const [b, g] = held(45 + ((k % 100) / 100 - .5) * 1.2, ((k % 37) / 37 - .5) * 1.2); t.feed(b, g, 0, (at += 16)); most = Math.max(most, Math.hypot(t.x, t.y)); } assert.ok(most < .03, String(most)); });
test('whoever leans much too far gets back to the middle at once and not only after half a turn', () => { const t = new Tilt(); let at = fly(t, 0, 1, () => held(45, 0)); t.waiting = false; at = fly(t, at, 1, () => held(45, 60)); assert.equal(t.x, 1); fly(t, at, .5, () => held(45, 60 - SIDE * 1.15)); near(t.x, 0, .05); });
test('turning the picture round starts from a new middle', () => { const t = new Tilt(); let at = fly(t, 0, 1, () => held(45, 0)); t.waiting = false; fly(t, at, .2, () => held(45, 0, 90), 90); near(t.x, 0, .02); near(t.y, 0, .02); });
test('a shake does one trick, not five, and does not steer', () => { let n = 0; const t = new Tilt({ shaken: () => n++ }); t.jolt(30, 0); assert.equal(n, 0, 'nothing before the phone has said how it is held'); let at = fly(t, 0, 1, () => held(45, 0)); t.waiting = false; for (let i = 0; i < 12; i++) { t.jolt(8 + (i % 3) * 6, (at += 40)); t.feed(...held(45, 25), 0, at); } assert.equal(n, 1); t.jolt(4, at + 2000); assert.equal(n, 1); t.jolt(20, at + 2000); assert.equal(n, 2); });
test('a phone that says nothing, or says null, leaves the steering to the finger', () => { const t = new Tilt(); t.feed(null, null, 0, 10); assert.equal(t.live, false); });
