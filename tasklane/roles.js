/* Who may see and do what: a small, made-up model for the demo. It decides what the assistant reads, says and changes (answers.js, assistant.js).
   It is an illustration and not security: everything is in this browser, the role is picked from a list, and the pages themselves show all of the
   demo whatever the role. In a real product a server has to decide this, for the pages and the assistant alike.

   The signed-in person stays the same; only their role changes. "Theirs" is a task they are assigned to or asked for, and their department is that of their profile.
     Work          a member: own department and theirs, of the rest only totals. A lead: also titles, people, status and dates of the rest. An executive: all.
     Prices        a member: on tasks assigned to them. A lead: also those of the department. An executive: all.
     Margins, vendor discounts and rebates      executives.
     Requests      a member: those their department sends or gets, their own, and those about a task they may read in full; of the rest only totals. A lead:
     and Sync      also departments, people, status and dates of the rest, and what a request is called. An executive: all. Amounts in them as above.
     Meetings      everyone sees them. Changing and cancelling, a member: those they host. A lead: also those of the department. An executive: all (meetings.js).
     Changes       a member: tasks assigned to them. A lead: also those of the department. An executive: all. */
import { ME, TODAY, DEPTS, team, people, tasks, byKey, commentsOn, story, when, ago, dayOf, isDone, isLate, waitsFor, holdsUp } from "./data.js";
import { put } from "./kept.js";
import { requests, request, keyOf, taskOf, dealOf, isOpen, isLate as isOverdue, lastOf } from "./requests.js";
import { updates, update, isNew } from "./updates.js";

export const ROLES = {
  member: { name: "Member", a: "a member", can: d => [["Work", `All of ${d}, and tasks you have or asked for. Of other departments only totals.`], ["Requests and Sync", `What ${d} asks, is asked or posts, and what is about your tasks. Of the rest only totals.`], ["Prices", "On tasks assigned to you."], ["Margins and discounts", "Not shown."], ["Changes", "Tasks assigned to you."], ["Meetings", "Change and cancel those you host."]] },
  lead: { name: "Department lead", a: "a department lead", can: d => [["Work", `All of ${d}, and tasks you have or asked for. Of other departments titles, people, status and dates.`], ["Requests and Sync", `What ${d} asks, is asked or posts, and what is about your tasks. Of the rest not the texts.`], ["Prices", `On tasks of ${d}, and your own.`], ["Margins and discounts", "Not shown."], ["Changes", `Tasks of ${d}, and your own.`], ["Meetings", `Change and cancel those hosted in ${d}.`]] },
  exec: { name: "Executive", a: "an executive", can: () => [["Work", "All departments, in full."], ["Requests and Sync", "All."], ["Prices", "All."], ["Margins and discounts", "All."], ["Changes", "All tasks."], ["Meetings", "Change and cancel all."]] }
};
/* Kept in this browser as tasklane.role; anything else found there counts as the role that sees least. */
const read = () => { try { const r = JSON.parse(localStorage.getItem("tasklane.role"))?.role; return Object.hasOwn(ROLES, r) ? r : "member"; } catch { return "member"; } };
let now = read(); const ears = [];
export const role = () => now, onRole = f => ears.push(f); // f(): another role, chosen here or in another tab
function take(r) { if (r === now) return; now = r; for (const f of ears) f(); }
export function setRole(r) { if (!Object.hasOwn(ROLES, r)) return; put("role", { role: r }); take(r); }
addEventListener("storage", e => { if (e.storageArea === localStorage && (e.key === null || e.key === "tasklane.role")) take(read()); });

export const myDepts = () => team[ME].depts;
/* what: "outline" (title, person, status, dates), "see" (all of it but money), "prices", "margins" or "change". t: a task of data.js, as it is now. */
export function can(what, t, r = now) {
  if (!t || !Object.hasOwn(ROLES, r)) return false; if (r === "exec") return true;
  const mine = t.who === ME, ours = myDepts().includes(t.dept);
  return { outline: r === "lead" || ours || mine || t.by === ME, see: ours || mine || t.by === ME, prices: mine || r === "lead" && ours, margins: false, change: mine || r === "lead" && ours }[what] ?? false;
}
/* How much of a task is open, as a number: 0 nothing, 1 outline, 2 all but money, 3 with prices, 4 with margins. */
export const level = (t, r = now) => ["outline", "see", "prices", "margins"].reduce((n, what, i) => n === i && can(what, t, r) ? n + 1 : n, 0);
/* The same number for a request or a post on Sync. */
function reach(x, r) {
  if (r === "exec") return 4; const ours = [x.from, x.to, x.dept].some(d => myDepts().includes(d));
  return ours || x.who === ME || x.by === ME || can("see", byKey(x.task), r) ? x.who === ME || r === "lead" && ours ? 3 : 2 : r === "lead" ? 1 : 0;
}
/* ... and for anything an answer can be about: HAR-4, REQ-1 (a request) or SYNC-1 (a post). */
export function levelOf(key, r = now) {
  const [, kind, id] = key.match(/^(REQ|SYNC)-(\d+)$/) || [], x = kind && (kind === "REQ" ? request(+id) : update(+id)); return kind ? x ? reach(x, r) : 0 : level(byKey(key), r);
}

/* Money in texts people wrote. A sentence with an amount is a price; one with a share, a discount or what something costs us is about margins, and so is any
   amount in a task about those. It rather hides too much than too little. */
const AMOUNT = /[$€£¥₫]\s?\d|\d[\d.,]*\s?(?:[$€£¥₫]|usd|eur|gbp|vnd|dollars?|euros?)(?![a-z])/i, SHARE = /\d\s?(?:%|percent)|margin|discount|rebate|profit|costs us|what is left/i, ABOUT = /margin|discount|rebate/i;
const kind = (s, t) => { s = s.replace(/\b[A-Z]{3}-\d+\b/g, ""); const amount = AMOUNT.test(s); return SHARE.test(s) && (amount || /\d/.test(s)) || amount && ABOUT.test([t.title, ...t.labels].join(" ")) ? 4 : amount ? 3 : 0; };
const lineOf = l => l.map(p => p.at ? people[p.at]?.[0] ?? "Someone" : p.t ?? "").join("").trim();
const sentences = s => s.split(/(?<=[.?!])\s+(?=\S)/);
const veil = (s, t, n) => kind(s, t) > n ? "" : s, short = (s, t, n) => kind(s, t) > n ? s.replace(/[$€£¥₫]?\s?\d[\d.,]*\s?(?:%|percent|[$€£¥₫]|usd|eur|gbp|vnd|dollars?|euros?)?/gi, "[hidden]") : s; // a title or a checklist item stays, without its numbers

/* All the assistant ever gets to read: copies of what this role may see, with nothing of the rest but totals. Made anew for each question, from the data as it is then. */
export function view(r = now) {
  const names = new Map(), open = t => level(t, r);
  const ref = t => open(t) ? { key: t.key, title: names.get(t.key), who: t.who, due: t.due } : { dept: t.dept };
  for (const t of tasks) if (open(t)) names.set(t.key, short(t.title, t, open(t)));
  const seen = tasks.filter(open).map(t => {
    const n = open(t), out = { key: t.key, title: names.get(t.key), project: t.project, dept: t.dept, who: t.who, status: t.status, due: t.due, prio: t.prio, late: isLate(t), done: isDone(t), level: n, change: can("change", t, r), waits: isDone(t) ? [] : waitsFor(t).filter(o => !isDone(o)).map(ref), holds: holdsUp(t).filter(o => !isDone(o) && open(o)).map(ref) };
    if (n < 2) return out;
    let goal = false; const lines = t.desc.filter(b => b.k !== "files").flatMap(b => (b.k === "h" && (goal = /accepted when/i.test(b.of.map(lineOf).join(" "))), b.of).flatMap(l => (b.k === "p" ? sentences(lineOf(l)) : [lineOf(l)]).map(text => ({ k: b.k, text, goal })))), said = commentsOn(t).at(-1);
    const words = said && said.body.filter(b => !["quote", "files", "code"].includes(b.k)).flatMap(b => b.of.flatMap(l => sentences(lineOf(l)))).map(s => veil(s, t, n)).filter(Boolean).join(" ");
    return { ...out, by: t.by, parent: t.parent, text: lines.filter(l => l.text && kind(l.text, t) <= n), money: lines.filter(l => !l.goal && kind(l.text, t) && kind(l.text, t) <= n).map(l => ({ text: l.text, level: kind(l.text, t) })), hidden: Math.max(0, ...lines.filter(l => !l.goal).map(l => kind(l.text, t)).filter(k => k > n)), about: [...t.labels],
      steps: t.steps.map(s => ({ t: short(s.t, t, n), done: s.done })), said: words ? { who: said.who, text: words, when: when(said) } : null };
  });
  const count = list => ({ open: list.filter(t => !isDone(t)).length, late: list.filter(isLate).length, done: list.filter(isDone).length });
  return { role: r, mine: myDepts(), tasks: seen, closed: new Map(tasks.filter(t => !open(t)).map(t => [t.key, t.dept])), closedProjects: new Set(tasks.filter(t => !open(t)).map(t => t.project)),
    depts: Object.fromEntries(DEPTS.map(d => [d, count(tasks.filter(t => t.dept === d))])), news: news(r, names), ...between(r, ref) };
}
/* What departments ask and tell each other. asks and wall: totals, which every role may know. */
function between(r, ref) {
  const about = (x, title = "") => { const t = byKey(x.task); return { title: [title, t?.title].join(" "), labels: t?.labels || [] }; }, days = f => Math.floor(ago(f) / 864e5);
  const read = (text, t, n) => { const all = text.split("\n").flatMap(sentences).filter(Boolean); return { text: all.map(s => veil(s, t, n)).filter(Boolean).join(" "), hidden: Math.max(0, ...all.map(s => kind(s, t)).filter(k => k > n)) }; };
  const seen = requests().filter(q => reach(q, r)).map(q => {
    const n = reach(q, r), t = about(q, q.title), task = taskOf(q), last = lastOf(q), no = q.status === "declined" && q.log.findLast(e => e.did === "declined"), out = { key: keyOf(q), title: short(q.title, t, n), from: q.from, to: q.to, by: q.by, who: q.who, status: q.status, due: q.due, open: isOpen(q), late: isOverdue(q), task: task && ref(task), project: dealOf(q)?.project || task && level(task, r) && task.project || "", when: when(last), fresh: q.log.some(isNew), level: n };
    if (n < 2) return out; const why = read(q.why, t, n), reason = no?.note ? read(no.note, t, n) : null; return { ...out, ...why, reason: reason?.text, hidden: Math.max(why.hidden, reason?.hidden || 0) };
  });
  const posts = updates().filter(u => reach(u, r)).sort((a, b) => ago(a) - ago(b)).map(u => {
    const n = reach(u, r), task = byKey(u.task), out = { key: `SYNC-${u.id}`, dept: u.dept, who: u.who, kind: u.kind, from: u.from, task: task && ref(task), solved: !!u.solved, offers: u.offers, when: when(u), days: days(u), fresh: isNew(u), level: n };
    return n < 2 ? out : { ...out, ...read(u.text, about(u), n) };
  });
  const open = requests().filter(isOpen), stuck = updates().filter(u => !u.solved);
  return { requests: seen, posts, shutRequests: new Set(requests().filter(q => !reach(q, r)).map(keyOf)), shutPosts: updates().some(u => !reach(u, r)),
    asks: Object.fromEntries(DEPTS.map(d => [d, { to: open.filter(q => q.to === d).length, from: open.filter(q => q.from === d).length }])), wall: Object.fromEntries(DEPTS.map(d => [d, { blocked: stuck.filter(u => u.dept === d && u.kind === "blocked").length, help: stuck.filter(u => u.dept === d && u.kind === "help").length }])) };
}
const plain = html => html.replace(/<[^>]+>/g, "").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)); // the Activity's lines are made of HTML
function news(r, names) {
  return story().map(f => {
    const t = tasks.find(t => t.id === f.task), n = t ? level(t, r) : 0, text = plain(f.text), day = dayOf(f), days = day === "Today" ? 0 : day === "Yesterday" ? 1 : TODAY - Date.parse(`${/\d{4}$/.test(when(f)) ? when(f) : `${when(f)}, 2026`} UTC`) / 864e5;
    if (t ? !n || n < 2 && /“/.test(text) || kind(text, t) > n : r !== "exec" && !team[f.who].depts.some(d => myDepts().includes(d))) return null; // what a line quotes is a detail
    if ((text.match(/\b[A-Z]{3}-\d+\b/g) || []).some(k => byKey(k) && !level(byKey(k), r))) return null;
    return { who: f.who, text, key: t?.key, title: t ? names.get(t.key) : f.meta, dept: t?.dept, project: f.project, days, when: when(f) };
  }).filter(Boolean);
}
