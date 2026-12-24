/* Files attached to tasks and comments, kept in this browser (IndexedDB). A task or a comment holds only { file: id, name, size, w, h }; w and h are there for an image
   that can be shown. Nothing about a file is trusted: what it is comes from its first bytes, not from its name or the type it claims. Everything but
   the five image kinds is handed out as a plain download, so an HTML or SVG file never runs as part of this page. */
export const LARGEST = 10 * 1024 * 1024, MOST = 10, ROOM = 100 * 1024 * 1024; // one file, files in a comment, all together
export const SAMPLES = { // the team's, shipped with the demo
  "sample-answer": { name: "assistant-answer.webp", size: 40052, w: 720, h: 1120 },
  "sample-handover": { name: "assistant-handover.webp", size: 39668, w: 720, h: 1120 },
  "sample-script": { name: "demo-script.pdf", size: 35981 },
  "sample-licenses": { name: "harlow-licenses.csv", size: 285 },
  "sample-estimate": { name: "harlow-estimate.csv", size: 265 },
  "sample-budget": { name: "campaign-budget.csv", size: 215 },
  "sample-fields": { name: "customer-fields.csv", size: 389 },
  "sample-certifications": { name: "certifications.csv", size: 111 }
};
const urls = new Map(Object.entries(SAMPLES).map(([id, { name }]) => [id, new URL(`files/${name}`, import.meta.url).href]));

/* The files in a comment. */
export const filesOf = body => body.filter(b => b.k === "files").flatMap(b => b.of.flat());

let base = null;
const store = async (mode, use) => {
  base ??= new Promise((yes, no) => {
    const ask = indexedDB.open("tasklane", 1); ask.onupgradeneeded = () => ask.result.createObjectStore("files", { keyPath: "id" });
    ask.onsuccess = () => yes(ask.result); ask.onerror = ask.onblocked = () => no(ask.error);
  });
  const all = (await base).transaction("files", mode), got = use(all.objectStore("files"));
  return new Promise((yes, no) => { all.oncomplete = () => yes(got?.result); all.onabort = all.onerror = () => no(all.error); });
};

const text = (bytes, from, to) => String.fromCharCode(...bytes.slice(from, to));
function imageType(b) {
  return b[0] === 0x89 && text(b, 1, 4) === "PNG" ? "image/png" : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? "image/jpeg" : text(b, 0, 4) === "GIF8" ? "image/gif"
    : text(b, 0, 4) === "RIFF" && text(b, 8, 12) === "WEBP" ? "image/webp" : /^ftypavi[fs]$/.test(text(b, 4, 12)) ? "image/avif" : "";
}
const measure = url => new Promise(done => { const img = new Image(); img.onload = () => done(img.naturalWidth * img.naturalHeight <= 1e8 && { w: img.naturalWidth, h: img.naturalHeight }); img.onerror = () => done(null); img.src = url; });
const tame = name => name.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, "").slice(-120); // without marks that can make "exe.pdf" out of "fdp.exe"
const size = n => n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${+(n / 1024 / 1024).toFixed(1)} MB`;
export const sizeOf = f => size(f.size);
export const kindOf = f => f.name.match(/\.([a-z0-9]{1,5})$/i)?.[1].toUpperCase() ?? "File";

/* A profile photo: cut to a square and drawn anew as a small JPEG, so nothing of the file itself is kept, neither what a camera wrote in it nor
   anything hidden in it. Answers a data address; throws an Error that says what is wrong. */
export const LARGEST_PHOTO = 5 * 1024 * 1024, SIDE = 256;
export async function portrait(file) {
  const says = `“${tame(file.name || "image.png")}”`, fail = why => { throw new Error(why); };
  if (file.size > LARGEST_PHOTO) fail(`${says} is ${size(file.size)}. A photo can be up to ${size(LARGEST_PHOTO)}.`);
  let first; try { first = new Uint8Array(await file.slice(0, 16).arrayBuffer()); } catch { fail(`${says} could not be read.`); }
  const type = imageType(first); if (!type) fail(`${says} is not a photo that can be used here. Choose a JPG, PNG, GIF, WebP or AVIF.`);
  const url = URL.createObjectURL(new Blob([file], { type })), img = new Image();
  try {
    if (!await new Promise(done => { img.onload = () => done(true); img.onerror = () => done(false); img.src = url; })) fail(`${says} is damaged and could not be opened.`);
    const { naturalWidth: w, naturalHeight: h } = img, cut = Math.min(w, h); if (!cut || w * h > 6e7) fail(`${says} has too many pixels. Choose one of up to 60 megapixels.`);
    const canvas = Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE }), c = canvas.getContext("2d"); c.imageSmoothingQuality = "high"; c.fillStyle = "#fff"; c.fillRect(0, 0, SIDE, SIDE);
    c.drawImage(img, (w - cut) / 2, (h - cut) / 2, cut, cut, 0, 0, SIDE, SIDE); return canvas.toDataURL("image/jpeg", .85);
  } finally { URL.revokeObjectURL(url); }
}

/* Puts one file away. Answers what the comment holds, and whether it will still be there on the next page; throws an Error that says what is wrong. */
export async function keep(file) {
  const name = tame(file.name || "image.png"), says = `“${name}”`;
  if (file.size > LARGEST) throw new Error(`${says} is ${size(file.size)}. A file can be up to ${size(LARGEST)}.`);
  let first; try { first = new Uint8Array(await file.slice(0, 16).arrayBuffer()); } catch { throw new Error(`${says} could not be read. A folder can’t be attached.`); }
  if (!file.size) throw new Error(`${says} is empty.`);
  const id = `f-${crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`, type = imageType(first); let blob = new Blob([file], { type: type || "application/octet-stream" }), url = URL.createObjectURL(blob);
  const look = type && await measure(url); if (type && !look) { URL.revokeObjectURL(url); blob = new Blob([file], { type: "application/octet-stream" }); url = URL.createObjectURL(blob); }
  let lasts = true;
  try {
    const used = (await store("readonly", s => s.getAll())).reduce((n, f) => n + f.size, 0);
    if (used + file.size > ROOM) { URL.revokeObjectURL(url); throw Object.assign(new Error(`There is no room for ${says}: this demo keeps up to ${size(ROOM)} of files. Remove some first.`), { full: true }); }
    await store("readwrite", s => { s.put({ id, blob, size: file.size, added: Date.now() }); });
  } catch (e) {
    if (e.full) throw e;
    if (e?.name === "QuotaExceededError") { URL.revokeObjectURL(url); throw new Error(`This browser has no room left for ${says}.`); }
    lasts = false; // no storage at all: it is there until this page is left
  }
  urls.set(id, url); return [{ file: id, name, size: file.size, ...look }, lasts];
}
/* Its address, at once if it was used on this page before; else a promise of it, or of nothing when the file is gone. */
export function urlOf(id) {
  return urls.get(id) ?? store("readonly", s => s.get(id)).then(r => { if (!urls.has(id) && r?.blob instanceof Blob) urls.set(id, URL.createObjectURL(r.blob)); return urls.get(id); }, () => undefined);
}
export function discard(ids) {
  const own = ids.filter(id => !(id in SAMPLES)); if (!own.length) return;
  for (const id of own) { if (urls.has(id)) URL.revokeObjectURL(urls.get(id)); urls.delete(id); }
  store("readwrite", s => { for (const id of own) s.delete(id); }).catch(() => {});
}
/* Files nothing points at any more, such as those of a draft whose tab was closed. A week's grace, as another tab may still have one. */
export async function tidy(used) {
  try { discard((await store("readonly", s => s.getAll())).filter(f => !used.has(f.id) && Date.now() - f.added > 7 * 864e5).map(f => f.id)); } catch {}
}
