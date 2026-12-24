// Small tools every file of the page uses.
export const h = (tag, a = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) { if (v === null || v === undefined || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat(3).filter((x) => x !== null && x !== undefined && x !== false));
  return e;
};
// What this browser remembers: the best flight, and how you like to steer and hear it. It never leaves the browser.
export const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return store.mem[k] ?? null; } }, set: (k, v) => { store.mem[k] = v; try { localStorage.setItem(k, v); } catch { /* private window: this visit only */ } }, mem: {} };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export async function call(path, body) {
  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}), j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j;
}
