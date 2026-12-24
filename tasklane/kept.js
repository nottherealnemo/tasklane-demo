/* What outlives the tab: your profile and settings, tasks as you changed them, own comments, reactions and what was done with notifications, in localStorage. Attached files are in files.js. Each has a
   key of its own, so two open tabs never write over each other's. Storage that is missing, full or damaged is no error: put() says whether it
   worked, and load() passes over what it cannot read.
     tasklane.task.<key>            { v, … }   the fields of this task that you changed, or all of them, with id and made, if you created it
     tasklane.log.<id>              { v, task, made, field, from, to }        one change, for the Activity
     tasklane.next.<code>           the number the next task in a project gets, so no key is ever used twice
     tasklane.comment.<id>          { v, task, made, edited, body, parent }   task: its key, such as HAR-4
     tasklane.deleted.<id>          { v, task, made, reply }                  for its line in the Activity; it also outweighs a comment with this id
     tasklane.react.<id>.<emoji>    1
     tasklane.read.<notification>   1    also unread. (one that starts as read) and archive.
     tasklane.snooze.<notification>.<until> 1
     tasklane.me                    { v, name, display, email, role, depts, zone, week, off, photo }   see loadMe()
     tasklane.role, tasklane.chat.<role>   whom you view the demo as, and what the assistant was asked and said; see roles.js and assistant.js
     tasklane.worklog.*, tasklane.filed.*   the Work log and what was filed from it; see worklog.js and salesforce.js
     tasklane-meetings-v1           the meetings; see meetings.js
     tasklane.room.<meeting>        a meeting as you left it: how far it was, its notes and your choices there; see room.js
     tasklane.view.tasks            the Tasks page as it was last left, written like its address: "group=project&sort=title" */
const V = 1, KEY = /^tasklane\.(task|log|comment|deleted|react|read|unread|archive|snooze)\.(.+)$/;
export const isKept = key => key === null || KEY.test(key); // null: everything was cleared
export function put(name, value) {
  const text = JSON.stringify(typeof value === "object" ? { v: V, ...value } : value);
  try { localStorage.setItem(`tasklane.${name}`, text); return localStorage.getItem(`tasklane.${name}`) === text; } catch { return false; }
}
export function drop(name) { try { localStorage.removeItem(`tasklane.${name}`); } catch {} }

/* Your profile and settings. Whatever is not as it should be is left out, and the demo's own value counts instead. photo: a small JPEG this page
   drew itself (files.js), as a data address; nothing else is ever taken for one. */
export const LONGEST = { name: 60, display: 30, role: 60, email: 120 }, WEEK = [[1, "Monday"], [0, "Sunday"], [6, "Saturday"]];
/* One line of plain text, without marks that are not seen but turn what comes after them around. */
export const clean = (s, most) => [...s.replace(/[\p{Cc}\u2028\u2029]/gu, " ").replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/\s+/g, " ").trim()].slice(0, most).join("").trim();
export const isEmail = s => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(s), isPhoto = s => isText(s) && s.length < 3e5 && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(s);
const isZone = z => { try { return isText(z) && !!new Intl.DateTimeFormat("en-US", { timeZone: z }); } catch { return false; } };
export function loadMe() {
  let r; try { r = JSON.parse(localStorage.getItem("tasklane.me")); } catch {} if (r?.v !== V) return {};
  const found = {}; for (const k of ["name", "display", "role", "email"]) if (isText(r[k])) found[k] = clean(r[k], LONGEST[k]);
  if (!found.name) delete found.name; if (!isEmail(found.email)) delete found.email;
  if (isZone(r.zone)) found.zone = r.zone; if (WEEK.some(([n]) => n === r.week)) found.week = r.week; if (Array.isArray(r.off)) found.off = r.off.filter(isText); if (Array.isArray(r.depts)) found.depts = r.depts.filter(isText); if (isPhoto(r.photo)) found.photo = r.photo;
  return found;
}

const list = (x, ok) => Array.isArray(x) && x.length > 0 && x.every(ok), isText = s => typeof s === "string";
export const isFile = p => /^[\w-]{1,60}$/.test(p?.file) && isText(p.name) && p.name.length <= 200 && Number.isFinite(p.size);
const isPiece = p => isText(p?.t) || isText(p?.at) || isFile(p);
export const isBody = body => list(body, b => ["p", "h", "ul", "ol", "quote", "code", "files"].includes(b?.k) && list(b.of, l => Array.isArray(l) && l.every(p => isPiece(p) && !!p.file === (b.k === "files"))));
export const isTime = n => Number.isFinite(n) && n > 0;
/* The number of a new task in a project: one more than any it had, also if that one is gone. */
export function next(code, most) {
  let last = 0; try { last = Number(localStorage.getItem(`tasklane.next.${code}`)); } catch {} const n = Math.max(most + 1, Number.isSafeInteger(last) && last < 1e6 ? last : 0); put(`next.${code}`, n + 1); return n;
}
export function load() {
  const found = { tasks: new Map(), acts: [], comments: [], deleted: [], marks: new Set() }; let keys = []; try { keys = Object.keys(localStorage); } catch {}
  for (const key of keys) {
    const [, kind, name] = key.match(KEY) || []; if (!kind) continue;
    if (!["task", "log", "comment", "deleted"].includes(kind)) { found.marks.add(`${kind}.${name}`); continue; }
    try {
      const r = JSON.parse(localStorage.getItem(key)), id = +name; if (r?.v === V && kind === "task") found.tasks.set(name, r); if (kind === "task") continue;
      if (r?.v !== V || !Number.isSafeInteger(id) || typeof r.task !== "string" || !isTime(r.made)) continue;
      if (kind === "log") found.acts.push({ id, task: r.task, made: r.made, field: r.field, from: r.from, to: r.to });
      else if (kind === "deleted") found.deleted.push({ id, task: r.task, made: r.made, reply: !!r.reply });
      else if (isBody(r.body)) found.comments.push({ id, task: r.task, made: r.made, edited: isTime(r.edited) ? r.edited : 0, body: r.body, parent: Number.isSafeInteger(r.parent) ? r.parent : 0 });
    } catch {}
  }
  return found;
}
