// Exactly this many starts a minute from one place. Cloudflare's own limiter in front is only roughly right: on 23 December 2026
// it refused the 13th start in a minute and let the 14th through. The place is a network address. It is kept in memory for
// that minute, never written to storage and never logged.
export class Pace {
  constructor(most, ms = 60_000) { this.most = most; this.ms = ms; this.seen = new Map(); }
  ok(place, now = Date.now()) {
    if (this.seen.size > 500) for (const [k, times] of this.seen) if (times.at(-1) <= now - this.ms) this.seen.delete(k);
    const times = (this.seen.get(place) ?? []).filter((t) => t > now - this.ms);
    if (times.length >= this.most) { this.seen.set(place, times); return false; }
    times.push(now); this.seen.set(place, times);
    return true;
  }
}
