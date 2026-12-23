/* Tasklane's demo data, shared by its three pages. All people and work are fictional.
   Changes last while the tab is open: they are kept in sessionStorage when a page is left, and a new tab starts again. */
export const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

/* Dates are whole days since 1970 in UTC, so moving a bar is plain arithmetic. */
export const day = iso => Date.parse(iso) / 864e5, iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
export const fmt = (n, o = { month: "short", day: "numeric" }) => new Date(n * 864e5).toLocaleDateString("en-US", { ...o, timeZone: "UTC" });
export const TODAY = day("2026-10-15"), FIRST = day("2026-08-01"), LAST = day("2026-12-31");
export const MONTHS = [7, 8, 9, 10, 11].map(m => { const start = Date.UTC(2026, m, 1) / 864e5, end = Date.UTC(2026, m + 1, 0) / 864e5; return { start, end, len: end - start + 1, name: fmt(start, { month: "long", year: "numeric" }) }; });
export const THIS_MONTH = 2, monthOf = n => MONTHS.findIndex(m => n <= m.end);
export const span = (a, b) => a === b ? fmt(a) : `${fmt(a)} – ${monthOf(a) === monthOf(b) ? new Date(b * 864e5).getUTCDate() : fmt(b)}`;

export const STATUS = [["To do", "todo", "var(--kx-color-border-strong)"], ["In progress", "progress", "var(--kx-color-fg-disabled)"], ["In review", "review", "var(--kx-color-fg-muted)"], ["Completed", "done", "var(--kx-color-data-primary)"]];
export const statusName = key => STATUS.find(s => s[1] === key)[0];

export const ME = "MN";
export const people = { MN: ["Mai Nguyen", "Product designer"], TA: ["Tuan Anh"], LH: ["Linh Ha"], QP: ["Quang Pham"], DV: ["Dao Vu"] };
export const av = id => `<span class="kx-avatar" data-size="sm" title="${esc(people[id][0])}">${esc(people[id][0][0])}</span>`;  // one-letter initial; the full name stays in title and the surrounding text
export const avGroup = ids => `<span class="kx-avatar-group" aria-hidden="true">${ids.map(av).join("")}</span>`;

let uid = 0;
const task = (due, title, project, who, status, note = "") => ({ id: ++uid, due: day(`2026-${due}`), title, project, who, status, note });
export const tasks = [
  task("10-15", "Implement responsive layout", "Website redesign", "TA", "progress"),
  task("10-16", "Create user flow for onboarding", "Mobile app", "LH", "progress"),
  task("10-19", "Update branding assets", "Branding", "QP", "progress"),
  task("10-20", "Set up analytics tracking", "Growth", "DV", "progress"),
  task("10-22", "Usability test: checkout", "Mobile app", "MN", "progress", "Five people, 30 minutes each. Ask them to buy one item and change the address."),
  task("10-27", "Launch email sequence", "Growth", "TA", "progress"),

  task("08-27", "Audit current site content", "Website redesign", "MN", "done"),
  task("09-24", "Wireframe key pages", "Website redesign", "MN", "done"),
  task("10-14", "Design homepage hero section", "Website redesign", "TA", "done"),
  task("10-12", "Write homepage copy", "Website redesign", "MN", "progress", "Waiting for the new tagline from Quang."),
  task("10-14", "Choose type and color", "Website redesign", "MN", "review"),
  task("10-30", "Design pricing page", "Website redesign", "MN", "progress"),
  task("11-06", "Build page templates", "Website redesign", "TA", "todo"),
  task("11-10", "Check keyboard access", "Website redesign", "MN", "todo"),
  task("11-18", "Test forms on phones", "Website redesign", "TA", "todo"),
  task("11-20", "Set up redirects", "Website redesign", "TA", "todo"),
  task("12-04", "Prepare launch checklist", "Website redesign", "MN", "todo"),

  task("09-03", "Interview five customers", "Mobile app", "LH", "done"),
  task("09-29", "Build clickable prototype", "Mobile app", "LH", "done"),
  task("10-13", "Map sign-in screens", "Mobile app", "MN", "review"),
  task("11-03", "Design empty states", "Mobile app", "MN", "progress"),
  task("11-09", "Plan beta test", "Mobile app", "LH", "todo"),
  task("11-12", "Build push notifications", "Mobile app", "LH", "todo"),
  task("11-24", "Write app store listing", "Mobile app", "MN", "todo"),

  task("10-01", "Collect moodboard references", "Branding", "QP", "done"),
  task("10-29", "Explore logo directions", "Branding", "QP", "review"),
  task("10-29", "Review logo options", "Branding", "MN", "todo"),
  task("11-12", "Write brand guidelines", "Branding", "QP", "todo"),
  task("11-13", "Create slide template", "Branding", "QP", "todo"),

  task("08-20", "Plan channel budget", "Growth", "DV", "done"),
  task("10-14", "Write campaign brief", "Growth", "DV", "progress"),
  task("10-30", "Landing page A/B copy", "Growth", "DV", "review"),
  task("10-30", "Set up email segments", "Growth", "TA", "progress"),
  task("11-02", "Review ad results", "Growth", "DV", "review"),
  task("11-05", "Schedule social posts", "Growth", "DV", "todo"),
  task("11-17", "Draft holiday offer", "Growth", "DV", "todo"),
  task("11-19", "Design holiday banners", "Growth", "TA", "todo"),

  task("09-29", "Agree on portal scope", "Customer portal", "TA", "done"),
  task("10-13", "Test password reset", "Customer portal", "LH", "review"),
  task("10-30", "Build account settings", "Customer portal", "TA", "progress"),
  task("11-05", "Design billing pages", "Customer portal", "MN", "progress"),
  task("11-11", "Connect payment history", "Customer portal", "TA", "todo"),
  task("11-13", "Write help articles", "Customer portal", "LH", "todo"),

  task("10-13", "List data sources", "Data migration", "DV", "progress"),
  task("10-29", "Map customer fields", "Data migration", "DV", "review"),
  task("11-06", "Write import script", "Data migration", "DV", "review"),
  task("11-16", "Run trial import", "Data migration", "DV", "todo"),
  task("11-23", "Check imported records", "Data migration", "DV", "todo")
];
export const isDone = t => t.status === "done", isLate = t => !isDone(t) && t.due < TODAY;
const byDue = (a, b) => a.due - b.due;
/* The Overview's list: the next two weeks, plus anything created in this visit so a new task is never out of sight. */
export const upcoming = () => tasks.filter(t => t.made || t.due >= TODAY && t.due < TODAY + 14).sort(byDue);
export const counts = () => ({ total: tasks.length, overdue: tasks.filter(isLate).length, ...Object.fromEntries(STATUS.map(([, k]) => [k, tasks.filter(t => t.status === k).length])) });

const bars = (...list) => list.map(([from, to, label, who]) => ({ from: day(`2026-${from}`), to: day(`2026-${to}`), label, who }));
export const PROJECTS = [
  { name: "Website redesign", pct: 68, bars: bars(["08-10", "08-28", "Site audit", ["MN"]], ["09-07", "09-25", "Wireframes", ["MN", "TA"]], ["10-06", "10-14", "Design homepage", ["MN", "TA"]], ["11-02", "11-20", "Build pages", ["TA"]], ["12-01", "12-11", "Launch site", ["MN", "TA"]]) },
  { name: "Mobile app", pct: 45, bars: bars(["08-17", "09-04", "User research", ["LH"]], ["09-14", "09-30", "Prototype", ["LH"]], ["10-08", "10-24", "Build core features", ["LH"]], ["11-09", "11-27", "Beta testing", ["LH", "MN"]]) },
  { name: "Branding", pct: 20, bars: bars(["09-21", "10-02", "Moodboards", ["QP"]], ["10-12", "10-20", "Brand assets", ["QP"]], ["11-03", "11-13", "Guidelines", ["QP"]]) },
  { name: "Growth", pct: 60, bars: bars(["08-03", "08-21", "Channel plan", ["DV"]], ["09-08", "09-18", "Landing test", ["DV"]], ["10-16", "10-27", "Marketing campaign", ["DV", "TA"]], ["11-16", "12-04", "Holiday campaign", ["DV"]]) },
  { name: "Customer portal", pct: 35, bars: bars(["09-14", "09-29", "Scope", ["TA"]], ["10-05", "10-17", "Account pages", ["TA"]], ["11-02", "11-13", "Billing pages", ["TA", "LH"]]) },
  { name: "Data migration", pct: 10, bars: bars(["10-19", "10-29", "Map old data", ["DV"]], ["11-05", "11-25", "Move records", ["DV"]], ["12-07", "12-18", "Clean up", ["DV"]]) }
];
PROJECTS.forEach((p, i) => {
  p.bars.forEach((b, j) => Object.assign(b, { id: `${i}-${j}`, project: p }));
  Object.defineProperty(p, "tasks", { get: () => tasksIn(p).length });
});
const allBars = PROJECTS.flatMap(p => p.bars);
export const tasksIn = p => tasks.filter(t => t.project === p.name).sort(byDue);
export const teamOf = p => [...new Set([...p.bars.flatMap(b => b.who), ...tasksIn(p).map(t => t.who)])];

const log = (who, text, meta, at = "Just now") => ({ id: ++uid, who, text, meta, at });
export const feed = [
  log("TA", "<b>Tuan Anh</b> marked a task as completed", "Design homepage hero section", "2h ago"),
  log("LH", "<b>Linh Ha</b> added a new comment", "On “Create user flow for onboarding”", "4h ago"),
  log("QP", "<b>Quang Pham</b> uploaded 3 files", "Branding · logo exploration", "Yesterday"),
  log("DV", "<b>Dao Vu</b> moved a task to In review", "Growth · landing page A/B copy", "Yesterday"),
  log("MN", "<b>You</b> created a project", "Branding", "Oct 12")
];
export const notes = [
  { who: "TA", text: "<b>Tuan Anh</b> mentioned you in Design homepage", at: "12 min ago", unread: true, bar: "0-2" },
  { who: "MN", text: "<b>Implement responsive layout</b> is due today", at: "1h ago", unread: true, task: 1 },
  { who: "LH", text: "<b>Linh Ha</b> commented on Create user flow for onboarding", at: "4h ago", task: 2 },
  { who: "DV", text: "<b>Marketing campaign</b> starts tomorrow", at: "Yesterday", bar: "3-2" }
];
export const activity = { done: 0, created: 0 }; // what this visit adds to today on the Overview's chart

/* Every change to a task goes through here, so each page counts, logs and undoes it the same way. Both answer a note of what to take back,
   as plain data: revert() does that, on this page or on the next one. */
export function change(t, next) {
  const before = { ...t, was: t.was }, reopened = isDone(t) && next.status && next.status !== "done";
  Object.assign(t, next);
  if (isDone(t) && !isDone(before)) t.was = before.status; // unticking it goes back to where it was
  const n = isDone(t) - isDone(before); activity.done += n;
  const old = reopened ? feed.findIndex(f => f.done === t.id) : -1, gone = old < 0 ? [] : feed.splice(old, 1);
  const text = n > 0 ? "marked a task as completed" : t.who !== before.who ? `handed a task to ${t.who === ME ? "you" : esc(people[t.who][0])}`
    : t.status !== before.status ? !gone.length && `moved a task to ${statusName(t.status)}` : t.due !== before.due && `moved a task to ${fmt(t.due)}`;
  const entry = text && { ...log(ME, `<b>You</b> ${text}`, t.title), done: n > 0 && t.id }; if (entry) feed.unshift(entry);
  return { task: t.id, before, n, entry: entry && entry.id, old, gone };
}
export function addTask(title, project, due, status = "todo") {
  const t = { ...task("10-15", title, project, ME, status), due, made: true }, entry = log(ME, "<b>You</b> created a task", `${title} · ${project}`);
  tasks.push(t); feed.unshift(entry); activity.created++;
  return [t, { task: t.id, made: true, entry: entry.id }];
}
export function revert({ task, made, before, n, entry, old, gone, bar, from, to, label, pct }) {
  if (bar) { const b = allBars.find(b => b.id === bar); Object.assign(b, { from, to }); if (label) { b.label = label; b.project.pct = pct; } return; }
  const t = tasks.find(t => t.id === task);
  if (made) { if (isDone(t)) change(t, { status: t.was }); tasks.splice(tasks.indexOf(t), 1); activity.created--; } else { Object.assign(t, before); activity.done -= n; }
  if (entry) feed.splice(feed.findIndex(f => f.id === entry), 1);
  if (gone?.length) feed.splice(old, 0, ...gone);
}
export const undos = []; // what Ctrl+Z can take back, newest last: { text, what, left }. left: how long its toast still has

const KEY = "tasklane.data", saved = JSON.parse(sessionStorage.getItem(KEY));
if (saved) {
  uid = saved.uid; Object.assign(people, saved.people); Object.assign(activity, saved.activity);
  tasks.splice(0, Infinity, ...saved.tasks); feed.splice(0, Infinity, ...saved.feed);
  notes.forEach((n, i) => n.unread = saved.unread[i]); undos.push(...saved.undos || []);
  PROJECTS.forEach((p, i) => p.pct = saved.pct[i]); allBars.forEach((b, i) => Object.assign(b, saved.bars[i]));
}
let old = false;
addEventListener("pagehide", e => {
  if (old) { e.stopImmediatePropagation(); return; } // nothing from it goes along, here or in the scripts after this one
  sessionStorage.setItem(KEY, JSON.stringify({
  uid, people, activity, tasks, feed, undos: undos.map(({ text, what, left }) => ({ text, what, left: left?.() })), unread: notes.map(n => !!n.unread), pct: PROJECTS.map(p => p.pct), bars: allBars.map(({ from, to, label }) => ({ from, to, label }))
  }));
});
addEventListener("pageshow", e => { if (e.persisted) { old = true; location.reload(); } }); // a page brought back whole by the Back button would show old data
