// One helper for small drawings.
const NS = 'http://www.w3.org/2000/svg';
export const svg = (tag, a = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); e.append(...kids); return e; };
