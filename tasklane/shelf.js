/* Requests and updates are kept like tasks and comments: each has a key of its own in localStorage (tasklane.<kind>.<id>), so two open tabs never write
   over each other's. A sample is only stored once it was changed. What the browser refuses to store lasts as long as the tab. Whatever is found there
   is looked at before it is used, and passed over if it is not as it should be. */
import { gather } from "./data.js";
import { put, drop, clean } from "./kept.js";

const V = 1, KEY = "tasklane.loose", shelves = new Map(); let kept = {}; try { kept = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch {}
/* More than one line of plain text. */
export const cleanText = (s, most) => [...s.replace(/\r\n?/g, "\n").split("\n").map(l => clean(l, most)).join("\n").replace(/\n{3,}/g, "\n\n").trim()].slice(0, most).join("").trim();
export const isId = n => Number.isSafeInteger(n) && n > 0;

/* right(r, sample): the record with only what belongs in it, or null if it cannot be used. Records are never changed in place: save() takes a new one. */
export function shelf(kind, samples, right) {
  const start = new Map(samples.map(s => [s.id, s])), loose = new Map(), path = id => `${kind}.${id}`, of = new RegExp(`^tasklane\\.${kind}\\.(\\d+)$`); let all = [];
  const safely = (r, id) => { try { return r?.v === V && (r.gone ? { id, gone: true } : right({ ...r, id }, start.get(id))); } catch { return null; } };
  function read() {
    const found = new Map(start), take = (id, r) => { const x = isId(id) && safely(r, id); if (x) x.gone ? found.delete(id) : found.set(id, x); }; let keys = []; try { keys = Object.keys(localStorage); } catch {}
    for (const key of keys) { const id = +key.match(of)?.[1]; if (id) try { take(id, JSON.parse(localStorage.getItem(key))); } catch {} }
    for (const [id, r] of loose) take(id, r); all = [...found.values()];
  }
  function store(id, r) { loose.delete(id); if (r ? !put(path(id), r) : (drop(path(id)), false)) loose.set(id, { v: V, ...r }); }
  const me = {
    list: () => all, find: id => all.find(r => r.id === id),
    save(r) { const { id, ...rest } = r; store(id, JSON.stringify(r) === JSON.stringify(start.get(id)) ? null : rest); read(); gather(); },
    remove(id) { store(id, start.has(id) ? { gone: true } : null); read(); gather(); },
    loose: () => [...loose], reload: read
  };
  if (Array.isArray(kept[kind])) for (const e of kept[kind]) if (Array.isArray(e) && isId(e[0]) && e[1]) loose.set(e[0], e[1]);
  for (const [id, r] of [...loose]) { const { v, ...rest } = r; if (put(path(id), rest)) loose.delete(id); } // there may be room by now
  shelves.set(kind, me); read(); return me;
}
addEventListener("storage", e => {
  if (e.storageArea !== localStorage) return; const kind = e.key?.split(".")[1]; if (e.key !== null && !shelves.has(kind)) return;
  for (const s of e.key === null ? shelves.values() : [shelves.get(kind)]) s.reload(); gather();
});
addEventListener("pagehide", () => { try { sessionStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...shelves].map(([k, s]) => [k, s.loose()])))); } catch {} });
