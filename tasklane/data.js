/* Tasklane's demo data, shared by its pages: the work of Fernhill Digital, which sells and sets up software of other vendors. The company, its people,
   its customers, prices and deals are all invented (work.js holds what is in each task).
   What you change in a task, tasks you create, own comments, their files, reactions, your profile and settings, and what was done with notifications are
   kept in this browser: see kept.js and files.js. The plan's bars, half-typed text and what can be undone last while the tab is open, in sessionStorage. */
import { emojiName } from "../components/emoji-picker/emoji-data.js";
import { put, drop, load, isKept, loadMe, next, clean, isBody, isFile, isTime } from "./kept.js";
import { filesOf, discard, tidy, SAMPLES } from "./files.js";
import { WORK } from "./work.js";
export const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

/* Dates are whole days since 1970 in UTC, so moving a bar is plain arithmetic. */
export const day = iso => Date.parse(iso) / 864e5, iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
export const fmt = (n, o = { month: "short", day: "numeric" }) => new Date(n * 864e5).toLocaleDateString("en-US", { ...o, timeZone: "UTC" });
export const TODAY = day("2026-10-15"), FIRST = day("2026-08-01"), LAST = day("2026-12-31");
export const MONTHS = [7, 8, 9, 10, 11].map(m => { const start = Date.UTC(2026, m, 1) / 864e5, end = Date.UTC(2026, m + 1, 0) / 864e5; return { start, end, len: end - start + 1, name: fmt(start, { month: "long", year: "numeric" }) }; });
export const THIS_MONTH = 2, monthOf = n => MONTHS.findIndex(m => n <= m.end);
export const span = (a, b) => a === b ? fmt(a) : `${fmt(a)} – ${monthOf(a) === monthOf(b) ? new Date(b * 864e5).getUTCDate() : fmt(b)}`;

/* Name, key, colour for charts. Its icon is statusIcon(key), from components/status-icon. */
export const STATUS = [["To do", "todo", "var(--kx-color-workflow-todo)"], ["In progress", "progress", "var(--kx-color-workflow-progress)"], ["In review", "review", "var(--kx-color-workflow-review)"], ["Completed", "done", "var(--kx-color-workflow-done)"]];
export const statusName = key => STATUS.find(s => s[1] === key)[0];

export const ME = "MN";
/* depts: the departments they belong to, most of them to one. The first is where a task goes that they are given. */
export const DEPTS = ["Sales", "Pre-sales solutions", "Partner management", "Delivery", "Customer success", "Marketing", "Finance"];
export const team = {
  MN: { name: "Mai Nguyen", role: "Solutions consultant", depts: ["Pre-sales solutions"], email: "mai.nguyen@example.com", zone: "Asia/Ho_Chi_Minh" },
  TA: { name: "Tuan Anh", role: "Delivery lead", depts: ["Delivery"], email: "tuan.anh@example.com", zone: "Asia/Ho_Chi_Minh" },
  LH: { name: "Linh Ha", role: "Customer success manager", depts: ["Customer success"], email: "linh.ha@example.com", zone: "Asia/Singapore" },
  QP: { name: "Quang Pham", role: "Partner manager", depts: ["Partner management", "Sales"], email: "quang.pham@example.com", zone: "Europe/Berlin" },
  DV: { name: "Dao Vu", role: "Account executive", depts: ["Sales"], email: "dao.vu@example.com", zone: "Australia/Sydney" },
  HL: { name: "Hanh Le", role: "Marketing manager", depts: ["Marketing"], email: "hanh.le@example.com", zone: "Asia/Ho_Chi_Minh" },
  SB: { name: "Sofia Berg", role: "Finance partner", depts: ["Finance"], email: "sofia.berg@example.com", zone: "Europe/Stockholm" },
  NR: { name: "Nikhil Rao", role: "Integration engineer", depts: ["Delivery", "Pre-sales solutions"], email: "nikhil.rao@example.com", zone: "Asia/Kolkata" }
};
export const people = Object.fromEntries(Object.entries(team).map(([id, p]) => [id, [p.name, p.role]])); // what they are called on every page, and what they do

/* What the signed-in person set on the settings page. display: what to be called instead of the full name. week: the day it starts on, 0 for Sunday.
   off: kinds of notifications that do not come.
   depts: the departments you belong to, at least one, the main one first. It is kept in this browser (kept.js); while that is not possible, the tab keeps it. */
export const me = {}; const START_DEPT = Object.fromEntries(Object.entries(team).map(([id, p]) => [id, p.depts[0]])), START = { ...team[ME], display: "", week: 1, off: [], photo: "" };
let meKept = true, photo = ""; // photo: an address of it that is short enough to be on every avatar
const meEars = []; export const onMe = f => meEars.push(f); // f(): something of it changed, here or in another tab
function takeMe(mine) {
  const was = me.photo; Object.assign(me, START, mine); me.depts = [...new Set(me.depts)].filter(d => DEPTS.includes(d)); if (!me.depts.length) me.depts = START.depts; for (const k of ["name", "role", "email", "zone", "depts"]) team[ME][k] = me[k]; people[ME] = [me.display || me.name, me.role];
  if (me.photo === was) return; if (photo) URL.revokeObjectURL(photo); photo = "";
  if (me.photo) try {
    photo = URL.createObjectURL(new Blob([Uint8Array.from(atob(me.photo.split(",")[1]), c => c.charCodeAt(0))], { type: "image/jpeg" }));
    const img = new Image(), { photo: mine } = me; img.onerror = () => { if (me.photo === mine) { takeMe({ ...me, photo: "" }); tellMe(); } }; img.src = photo; // stored, but damaged
  } catch { me.photo = ""; }
}
const tellMe = () => { gather(); for (const f of meEars) f(); };
export function saveMe(next) { takeMe({ ...meKept ? loadMe() : me, ...next }); meKept = put("me", me); tellMe(); return meKept; }
addEventListener("storage", e => { if (e.storageArea === localStorage && (e.key === null || e.key === "tasklane.me")) { meKept = true; takeMe(loadMe()); tellMe(); } });
takeMe(loadMe());

export const face = id => id === ME && photo ? `<img src="${photo}" alt="">` : esc([...people[id][0]][0]); // the photo, or a one-letter initial; the full name stays in title and the surrounding text
export const av = (id, size = "sm") => `<span class="kx-avatar" data-size="${size}" title="${esc(people[id][0])}">${face(id)}</span>`;
export const avGroup = ids => `<span class="kx-avatar-group" aria-hidden="true">${ids.map(av).join("")}</span>`;

/* A task. key: its number in its project, which it keeps for good: its address, its links to other tasks and what is stored of it go by that.
   by: who asked for it. dept: the department it is in now. on, start, due: days; start can be 0 for none. est: points, or 0. parent: the key of the task it is part of, or "".
   blocked: keys of what it waits for. near: keys of related ones, kept with one of the two. desc: a text as in rich.js. steps: { id, t, done }. links: { id, url, name }.
   files: as in a comment. was: its status before it was completed. made: when it was created in this browser; samples have none. */
class Task { get note() { return [this.key, this.dept, ...this.labels, ...this.desc.flatMap(b => b.of).map(l => l.map(p => p.t || "").join("")), ...this.steps.map(s => s.t)].join(" "); } } // what a search also finds it by
export const PRIO = [["Urgent", "urgent"], ["High", "high"], ["Medium", "medium"], ["Low", "low"], ["No priority", "none"]], EST = [1, 2, 3, 5, 8, 13];
export const prioName = key => PRIO.find(p => p[1] === key)[0], points = n => n ? `${n} ${n === 1 ? "point" : "points"}` : "No estimate";
export const LABELS = [...new Set(Object.values(WORK).flatMap(w => w.labels))].sort();
const KEYED = /^[A-Z]{3}-\d{1,6}$/;
/* The texts of work.js as blocks. */
const pieces = s => s.split(/(\*\*.+?\*\*|`.+?`|@[A-Z]{2}\b)/).filter(Boolean).map(t => t.startsWith("**") ? { t: t.slice(2, -2), b: 1 } : t[0] === "`" ? { t: t.slice(1, -1), c: 1 } : t[0] === "@" && team[t.slice(1)] ? { at: t.slice(1) } : { t });
function blocks(text) {
  const out = []; let last = null; for (const l of text.split("\n")) {
    const [, mark, rest] = l.match(/^(## |- |\d+\. |> )?(.*)$/), k = !mark ? "p" : mark === "## " ? "h" : mark === "- " ? "ul" : mark === "> " ? "quote" : "ol";
    if (!rest) last = null; else if (last?.k === k && k !== "h") last.of.push(pieces(rest)); else out.push(last = { k, of: [pieces(rest)] });
  }
  return out;
}
let uid = 0;
const at = d => d ? day(`2026-${d}`) : 0, task = (due, title, project, who, status) => {
  const w = WORK[title]; return Object.assign(new Task(), { id: ++uid, key: w.key, due: at(due), title, project, who, status, was: "", by: w.by, dept: w.dept || START_DEPT[who], on: at(w.on), start: at(w.start), prio: w.prio, est: w.est, labels: w.labels, parent: w.parent || "",
    blocked: w.blocked || [], near: w.near || [], desc: blocks(w.text), steps: w.steps.map((s, i) => ({ id: i + 1, t: s.replace(/^x /, ""), done: s.startsWith("x ") })), links: (w.links || []).map(([url, name], i) => ({ id: i + 1, url, name })), files: (w.files || []).map(file => ({ file, ...SAMPLES[file] })) });
};
export const tasks = [
  task("10-15", "Draft the delivery plan for Harlow", "Harlow Retail CRM", "TA", "progress"),
  task("10-16", "Write the onboarding plan for pilot customers", "Support Assistant", "LH", "progress"),
  task("10-19", "Get the Harlow discount approved by Salesforce", "Partner renewals", "QP", "progress"),
  task("10-20", "Set up lead tracking from form to deal", "Autumn campaign", "DV", "progress"),
  task("10-22", "Test the assistant with five support agents", "Support Assistant", "MN", "progress"),
  task("10-27", "Send the webinar invitations", "Autumn campaign", "HL", "progress"),

  task("08-27", "Run discovery workshops at Harlow", "Harlow Retail CRM", "MN", "done"),
  task("09-24", "Design the Salesforce solution", "Harlow Retail CRM", "MN", "done"),
  task("10-14", "Estimate the delivery work", "Harlow Retail CRM", "TA", "done"),
  task("10-12", "Finish the Harlow proposal", "Harlow Retail CRM", "MN", "progress"),
  task("10-14", "Choose Salesforce editions and licenses", "Harlow Retail CRM", "MN", "review"),
  task("10-30", "Prepare the service desk demo", "Harlow Retail CRM", "MN", "progress"),
  task("11-06", "Set up the Salesforce test system", "Harlow Retail CRM", "TA", "todo"),
  task("11-10", "Check roles and access with Harlow", "Harlow Retail CRM", "MN", "todo"),
  task("11-18", "Test the store manager screens on phones", "Harlow Retail CRM", "TA", "todo"),
  task("11-20", "Move contacts from spreadsheets", "Harlow Retail CRM", "NR", "todo"),
  task("12-04", "Prepare the go-live checklist", "Harlow Retail CRM", "MN", "todo"),

  task("09-03", "Interview five support teams", "Support Assistant", "LH", "done"),
  task("09-29", "Build the first version of the assistant", "Support Assistant", "NR", "done"),
  task("10-13", "Define when the assistant hands over to a person", "Support Assistant", "MN", "review"),
  task("11-03", "Put together the package sheet", "Support Assistant", "MN", "progress"),
  task("11-09", "Plan the pilot with two customers", "Support Assistant", "LH", "todo"),
  task("11-12", "Connect the assistant to Salesforce cases", "Support Assistant", "NR", "todo"),
  task("11-24", "Write the AWS Marketplace listing", "Support Assistant", "MN", "todo"),

  task("10-01", "Count certifications per vendor", "Partner renewals", "QP", "done"),
  task("10-29", "Compare partner programs for 2027", "Partner renewals", "QP", "review"),
  task("10-29", "Choose the partner level for Google Cloud", "Partner renewals", "MN", "todo"),
  task("11-12", "Renew the Oracle partner agreement", "Partner renewals", "QP", "todo"),
  task("11-13", "Reconcile vendor rebates for Q3", "Partner renewals", "SB", "todo"),

  task("08-20", "Plan the campaign budget", "Autumn campaign", "HL", "done"),
  task("10-14", "Write the campaign brief", "Autumn campaign", "HL", "progress"),
  task("10-30", "Write two versions of the landing page", "Autumn campaign", "HL", "review"),
  task("10-30", "Sort contacts into three lead groups", "Autumn campaign", "DV", "progress"),
  task("11-02", "Review the ad results", "Autumn campaign", "HL", "review"),
  task("11-05", "Hold the Support Assistant webinar", "Autumn campaign", "HL", "todo"),
  task("11-17", "Draft the year-end offer", "Autumn campaign", "DV", "todo"),
  task("11-19", "Check the margin of the year-end offer", "Autumn campaign", "SB", "todo"),

  task("09-29", "Agree on the scope with Brightwater", "Brightwater Clinics", "TA", "done"),
  task("10-13", "Test sign-in at the pilot clinic", "Brightwater Clinics", "LH", "review"),
  task("10-30", "Move the pilot group to Google Workspace", "Brightwater Clinics", "TA", "progress"),
  task("11-05", "Design the support plan", "Brightwater Clinics", "MN", "progress"),
  task("11-11", "Set up monthly billing for Brightwater", "Brightwater Clinics", "SB", "todo"),
  task("11-13", "Train the clinic managers", "Brightwater Clinics", "LH", "todo"),

  task("10-13", "List the systems Orchard uses today", "Orchard Foods ERP", "NR", "progress"),
  task("10-29", "Map customer fields to NetSuite", "Orchard Foods ERP", "NR", "review"),
  task("11-06", "Write the NetSuite import script", "Orchard Foods ERP", "NR", "review"),
  task("11-16", "Run a trial import into NetSuite", "Orchard Foods ERP", "NR", "todo"),
  task("11-23", "Check the opening balances", "Orchard Foods ERP", "SB", "todo")
];
export const byKey = key => tasks.find(t => t.key === key);
for (const [i, t] of tasks.entries()) t.near = t.near.filter(k => !tasks.slice(0, i).some(o => o.key === k && o.near.includes(t.key))); // work.js says it with both
/* A new task or comment gets a number no other one ever gets, so an old link or a stored comment can never land on a different one. */
let newestId = 0; const fresh = () => newestId = Math.max(newestId + 1, Date.now() * 4096 + Math.floor(Math.random() * 4096)); // always more than the one before
export const isDone = t => t.status === "done", isLate = t => !isDone(t) && t.due < TODAY;
const byDue = (a, b) => a.due - b.due;
/* The Overview's list: the next two weeks, plus anything created today so a new task is never out of sight. */
export const upcoming = () => tasks.filter(t => t.made > Date.now() - DAY || t.due >= TODAY && t.due < TODAY + 14).sort(byDue);
export const counts = () => ({ total: tasks.length, overdue: tasks.filter(isLate).length, ...Object.fromEntries(STATUS.map(([, k]) => [k, tasks.filter(t => t.status === k).length])) });

const bars = (...list) => list.map(([from, to, label, who]) => ({ from: day(`2026-${from}`), to: day(`2026-${to}`), label, who }));
/* code: how the keys of its tasks begin. */
export const PROJECTS = [
  { name: "Harlow Retail CRM", code: "HAR", pct: 68, bars: bars(["08-10", "08-28", "Discovery", ["MN"]], ["09-07", "09-25", "Solution design", ["MN", "TA"]], ["10-06", "10-14", "Proposal and contract", ["MN", "TA"]], ["11-02", "11-20", "Set up Salesforce", ["TA", "NR"]], ["12-01", "12-11", "Go live", ["MN", "TA"]]) },
  { name: "Support Assistant", code: "SUP", pct: 45, bars: bars(["08-17", "09-04", "Customer interviews", ["LH"]], ["09-14", "09-30", "First version", ["NR"]], ["10-08", "10-24", "Pilot preparation", ["LH"]], ["11-09", "11-27", "Pilot with two customers", ["LH", "MN"]]) },
  { name: "Partner renewals", code: "PAR", pct: 20, bars: bars(["09-21", "10-02", "Certification check", ["QP"]], ["10-12", "10-20", "Salesforce discount", ["QP"]], ["11-03", "11-13", "Renewal paperwork", ["QP"]]) },
  { name: "Autumn campaign", code: "AUT", pct: 60, bars: bars(["08-03", "08-21", "Plan and budget", ["HL"]], ["09-08", "09-18", "Page test", ["HL"]], ["10-16", "10-27", "Webinar campaign", ["HL", "DV"]], ["11-16", "12-04", "Year-end offer", ["DV"]]) },
  { name: "Brightwater Clinics", code: "BRI", pct: 35, bars: bars(["09-14", "09-29", "Scope", ["TA"]], ["10-05", "10-17", "Pilot group", ["TA"]], ["11-02", "11-13", "Move all clinics", ["TA", "LH"]]) },
  { name: "Orchard Foods ERP", code: "ORC", pct: 10, bars: bars(["10-19", "10-29", "Map old data", ["NR"]], ["11-05", "11-25", "Move records", ["NR"]], ["12-07", "12-18", "Clean up", ["NR"]]) }
];
PROJECTS.forEach((p, i) => {
  p.bars.forEach((b, j) => Object.assign(b, { id: `${i}-${j}`, project: p }));
  Object.defineProperty(p, "tasks", { get: () => tasksIn(p).length });
});
const allBars = PROJECTS.flatMap(p => p.bars);
export const tasksIn = p => tasks.filter(t => t.project === p.name).sort(byDue);
export const teamOf = p => [...new Set([...p.bars.flatMap(b => b.who), ...tasksIn(p).map(t => t.who)])];

/* kind and project are what the Activity page filters by and links to. */
export const KINDS = [["Completed", "done"], ["Created", "created"], ["Changes", "changed"], ["Comments", "comment"], ["Files", "file"]];
/* at: when, in words. What happens here has made instead, and when() keeps the words up to date. task: the task it is about, if it is about one. */
const log = (who, kind, project, text, meta, at, task) => ({ id: ++uid, who, kind, project, text, meta, at, made: 0, task });
/* When, in words. Real days are told as days of the demo, whose today is always TODAY. */
const HOUR = 36e5, DAY = 24 * HOUR, dated = n => fmt(n, { month: "short", day: "numeric", ...iso(n).slice(0, 4) !== iso(TODAY).slice(0, 4) && { year: "numeric" } });
export const when = f => { const past = Date.now() - f.made, min = Math.floor(past / 6e4); return !f.made ? f.at : min < 1 ? "Just now" : min < 60 ? `${min} min ago` : past < DAY ? `${Math.floor(past / HOUR)}h ago` : past < 2 * DAY ? "Yesterday" : dated(TODAY - Math.floor(past / DAY)); };
export const ago = f => { if (f.made) return Date.now() - f.made; const n = parseInt(f.at); return f.at === "Yesterday" ? DAY : / min /.test(f.at) ? n * 6e4 : /h ago/.test(f.at) ? n * HOUR : (TODAY - Date.parse(`${f.at} 2026 UTC`) / DAY) * DAY; };
const newest = list => list.map(f => [f, ago(f)]).sort((a, b) => a[1] - b[1]).map(([f]) => f);
export const dayOf = f => { // the Activity page's headings
  const days = Math.floor(ago(f) / DAY), n = TODAY - days, month = fmt(n, { month: "long" }), year = iso(n).slice(0, 4); if (days < 2) return days < 1 ? "Today" : "Yesterday";
  return year !== iso(TODAY).slice(0, 4) ? `${month} ${year}` : month === fmt(TODAY, { month: "long" }) ? `Earlier in ${month}` : month;
};
const named = title => tasks.find(t => t.title === title).id;
/* What the team did, as samples. Nothing changes it: what you do has lines of its own, see lines(). */
export const feed = [
  log("TA", "comment", "Harlow Retail CRM", "<b>Tuan Anh</b> added a new comment", "On “Estimate the delivery work”", "12 min ago", named("Estimate the delivery work")),
  log("LH", "comment", "Support Assistant", "<b>Linh Ha</b> replied to a comment", "On “Define when the assistant hands over to a person”", "38 min ago", named("Define when the assistant hands over to a person")),
  log("TA", "done", "Harlow Retail CRM", "<b>Tuan Anh</b> marked a task as completed", "Estimate the delivery work", "2h ago", named("Estimate the delivery work")),
  log("LH", "comment", "Support Assistant", "<b>Linh Ha</b> added a new comment", "On “Write the onboarding plan for pilot customers”", "4h ago", named("Write the onboarding plan for pilot customers")),
  log("QP", "file", "Partner renewals", "<b>Quang Pham</b> uploaded 3 files", "Partner renewals · program guides", "Yesterday"),
  log("HL", "changed", "Autumn campaign", "<b>Hanh Le</b> moved a task to In review", "Write two versions of the landing page", "Yesterday", named("Write two versions of the landing page")),
  log("MN", "created", "Partner renewals", "<b>You</b> created a task", "Choose the partner level for Google Cloud", "Oct 12", named("Choose the partner level for Google Cloud"))
];
/* What came before the Overview's recent activity. Only the Activity page shows it. */
export const earlier = [
  ["TA", "comment", "Support Assistant", "<b>Tuan Anh</b> replied to a comment", "On “Define when the assistant hands over to a person”", "Oct 9"],
  ["LH", "comment", "Support Assistant", "<b>Linh Ha</b> added a new comment", "On “Define when the assistant hands over to a person”", "Oct 9"],
  ["HL", "changed", "Autumn campaign", "<b>Hanh Le</b> moved a task to In review", "Review the ad results", "Oct 8"],
  ["TA", "changed", "Harlow Retail CRM", "<b>Tuan Anh</b> moved a task to In progress", "Draft the delivery plan for Harlow", "Oct 6"],
  ["TA", "done", "Brightwater Clinics", "<b>Tuan Anh</b> marked a task as completed", "Agree on the scope with Brightwater", "Sep 29"],
  ["NR", "done", "Support Assistant", "<b>Nikhil Rao</b> marked a task as completed", "Build the first version of the assistant", "Sep 29"],
  ["MN", "done", "Harlow Retail CRM", "<b>You</b> marked a task as completed", "Design the Salesforce solution", "Sep 24"],
  ["HL", "file", "Autumn campaign", "<b>Hanh Le</b> uploaded 2 files", "Autumn campaign · page test", "Sep 18"],
  ["LH", "done", "Support Assistant", "<b>Linh Ha</b> marked a task as completed", "Interview five support teams", "Sep 3"],
  ["MN", "done", "Harlow Retail CRM", "<b>You</b> marked a task as completed", "Run discovery workshops at Harlow", "Aug 27"],
  ["HL", "done", "Autumn campaign", "<b>Hanh Le</b> marked a task as completed", "Plan the campaign budget", "Aug 20"],
  ["DV", "created", "Harlow Retail CRM", "<b>Dao Vu</b> created a project", "Harlow Retail CRM", "Aug 10"],
  ["HL", "created", "Autumn campaign", "<b>Hanh Le</b> created a project", "Autumn campaign", "Aug 3"],
  ["MN", "comment", "Support Assistant", "<b>You</b> added a new comment", "On “Test the assistant with five support agents”", "Oct 13"],
  ["QP", "comment", "Support Assistant", "<b>Quang Pham</b> replied to a comment", "On “Test the assistant with five support agents”", "Oct 13"],
  ["TA", "comment", "Brightwater Clinics", "<b>Tuan Anh</b> added a new comment", "On “Design the support plan”", "Oct 12"],
  ["QP", "comment", "Support Assistant", "<b>Quang Pham</b> added a new comment", "On “Write the AWS Marketplace listing”", "Oct 12"],
  ["SB", "file", "Partner renewals", "<b>Sofia Berg</b> uploaded 4 files", "Partner renewals · vendor statements for Q3", "Oct 9"]
].map(([who, kind, project, text, meta, at], i) => ({ id: `e${i}`, who, kind, project, text, meta, at, made: 0, task: tasks.find(t => t.title === meta.replace(/^On “|”$/g, ""))?.id }));

/* Comments. body: see rich.js. parent: the comment it replies to, or 0; replies are one level deep. reactions: { emoji: who }. felt: { who: when they did }.
   Each one also has its line in the Activity. Only its author can edit or delete it.
   The team's are samples. Their numbers never change, as stored replies and reactions point at them. */
const say = (id, entry, body, reactions = {}, parent = 0) => { entry.comment = id; return { id, task: entry.task, who: entry.who, at: entry.at, made: 0, body, reactions, parent }; };
const samples = [
  say(101, earlier[1], [{ k: "p", of: [[{ t: "I added the messages for a handover outside office hours. Can you check the wording, " }, { at: "TA" }, { t: "?" }]] }]),
  say(102, earlier[0], [{ k: "p", of: [[{ t: "The wording works for me. Let’s say when someone will answer, not only that nobody is there." }]] }], {}, 101),
  say(103, feed[3], [{ k: "p", of: [[{ at: "MN" }, { t: " the sign-up step is " }, { t: "longer than we planned", b: 1 }, { t: ". Two ways to shorten it:" }]] }, { k: "ul", of: [[{ t: "split it into two calls of 30 minutes" }], [{ t: "read in the help pages first and ask for the rest later" }]] }], { "👀": ["TA"] }),
  say(104, feed[0], [{ k: "p", of: [[{ at: "MN" }, { t: " the estimate is final: 64 days, $60,800. Can you check that the proposal says the same?" }]] }]),
  say(105, feed[1], [{ k: "p", of: [[{ t: "It now says “We are back at 8:00 and will answer you first”. " }, { at: "MN" }, { t: ", can you add it to the test chat?" }]] }], {}, 101),
  { ...say(106, earlier[13], [{ k: "p", of: [[{ t: "These are the two conversations for the test, and the script. The handover is the one I " }, { t: "worry about most", b: 1 }, { t: "." }]] },
    { k: "files", of: ["sample-answer", "sample-handover", "sample-script"].map(file => [{ file, ...SAMPLES[file] }]) }],
    { "👍": ["QP"], "🎉": ["LH"] }), felt: { QP: "Oct 13", LH: "Oct 13" } },
  say(107, earlier[14], [{ k: "quote", of: [[{ t: "The handover is the one I worry about most." }]], from: 106, who: "MN" }, { k: "p", of: [[{ t: "Same here. Could the assistant say who takes over, by name? Then it feels less like being sent away." }]] }], {}, 106),
  say(108, earlier[15], [{ k: "p", of: [[{ t: "The due time only counts working hours, and " }, { t: "hours", c: 1 }, { t: " comes from the kind of request. This is what I use for it:" }]] },
    { k: "code", of: ["function due({ opened, hours = 8 }) {", "  const at = new Date(opened);", "  for (let left = hours; left > 0; left--) {", "    do at.setHours(at.getHours() + 1); while (!isOpen(at));", "  }", "  return at;", "}"].map(t => [{ t }]) }]),
  say(109, earlier[16], [{ k: "p", of: [[{ t: "Look at how calmly this film begins. Ours could start with one question from a customer in the same way: https://www.youtube.com/watch?v=aqz-KE-bpKQ" }]] }])
];
let own = [], deleted = [], marks = new Set(); // your comments, the ones you deleted, and what is stored of reactions and notifications
const flags = new Set(); // what of those could not be stored. As with comments that could not (kept: false), the tab keeps them
export const comments = []; // everyone's, oldest first
export const commentsOn = t => comments.filter(c => c.task === t.id);
export const drafts = {}; // what was typed but not posted, by field: see field() in detail.js

const keyOf = id => tasks.find(t => t.id === id)?.key, store = (kind, { id, task, kept, ...rest }) => !!keyOf(task) && put(`${kind}.${id}`, { task: keyOf(task), ...rest }); // a comment is stored with its task's key
const marked = name => flags.has(name) || marks.has(name);
function mark(name, on) { flags.delete(name); if (!on) drop(name); else if (!put(name, 1)) flags.add(name); }

/* Changes to tasks. A sample's record holds only what differs from how it started; that of a task created here holds all of it. What the browser could not
   store stays in loose, and with the tab, until it can. Whatever a stored record holds is looked at before it is used, and left out if it is not as it should be. */
const FIELDS = ["title", "desc", "project", "dept", "who", "status", "was", "due", "start", "prio", "est", "labels", "parent", "blocked", "near", "steps", "links", "files"];
const START_AS = new Map(tasks.map(t => [t.key, structuredClone({ ...t })])), loose = new Map(); // loose: key → record, or null for one that is to go
const oneOf = list => v => list.includes(v), text = most => v => typeof v === "string" && clean(v, most) === v && !!v, aDay = v => Number.isInteger(v) && v >= FIRST && v <= LAST, many = (most, ok) => v => Array.isArray(v) && v.length <= most && v.every(ok), aKey = v => typeof v === "string" && KEYED.test(v), anId = x => Number.isSafeInteger(x?.id);
export const isLink = url => { try { return typeof url === "string" && url.length <= 2000 && /^https?:$/.test(new URL(url).protocol); } catch { return false; } };
const RIGHT = { title: text(80), desc: v => Array.isArray(v) && (!v.length || isBody(v)), project: v => PROJECTS.some(p => p.name === v), dept: oneOf(DEPTS), who: v => Object.hasOwn(team, v), status: v => STATUS.some(s => s[1] === v), was: v => !v || STATUS.some(s => s[1] === v), due: aDay, start: v => v === 0 || aDay(v),
  prio: v => PRIO.some(p => p[1] === v), est: v => v === 0 || EST.includes(v), labels: many(LABELS.length, oneOf(LABELS)), parent: v => v === "" || aKey(v), blocked: many(50, aKey), near: many(50, aKey),
  steps: many(200, s => anId(s) && text(200)(s.t) && typeof s.done === "boolean"), links: many(50, l => anId(l) && isLink(l.url) && text(120)(l.name)), files: many(50, isFile) };
const right = r => Object.fromEntries(FIELDS.filter(k => k in r && RIGHT[k](r[k])).map(k => [k, r[k]]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const recordOf = t => t.made ? { id: t.id, made: t.made, ...Object.fromEntries(FIELDS.map(k => [k, t[k]])) } : Object.fromEntries(FIELDS.filter(k => !same(t[k], START_AS.get(t.key)[k])).map(k => [k, t[k]]));
function hold(t) { // stores it as it is now
  const r = recordOf(t); loose.delete(t.key); if (!Object.keys(r).length) drop(`task.${t.key}`); else if (!put(`task.${t.key}`, r)) loose.set(t.key, r);
}
const above = t => { const seen = [t]; for (let p = t; (p = byKey(p.parent)) && !seen.includes(p);) seen.push(p); return seen.slice(1); }; // what it is part of, nearest first
/* The samples as they started, with what is stored over them; the same objects as before, as pages hold on to them. */
function sortTasks(stored) {
  const all = new Map(stored); for (const [key, r] of loose) if (r) all.set(key, r);
  for (const [key, start] of START_AS) Object.assign(byKey(key), structuredClone(start), right(all.get(key) || {}));
  const own = new Map(); for (const [key, r] of all) if (!START_AS.has(key) && KEYED.test(key) && anId(r) && isTime(r.made) && ["title", "project", "who", "status", "due"].every(k => RIGHT[k](r[k]))) own.set(key, r);
  for (const t of tasks.filter(t => t.made && !own.has(t.key))) tasks.splice(tasks.indexOf(t), 1);
  for (const [key, r] of [...own].sort((a, b) => a[1].made - b[1].made)) { if (!byKey(key)) tasks.push(new Task()); const t = byKey(key) || tasks.at(-1); Object.assign(t, BLANK, { id: r.id, key, made: r.made, on: TODAY - Math.max(0, Math.floor((Date.now() - r.made) / DAY)), by: ME, dept: team[r.who].depts[0] }, right(r)); }
  for (const t of tasks) { // links to tasks that are gone, to itself or round in a circle
    t.blocked = t.blocked.filter(k => k !== t.key && byKey(k)); t.near = t.near.filter(k => k !== t.key && byKey(k)); if (t.parent && (!byKey(t.parent) || t.parent === t.key)) t.parent = "";
    for (let p = t, seen = new Set(); p; p = byKey(p.parent)) { if (seen.has(p)) { t.parent = ""; break; } seen.add(p); }
  }
}
const BLANK = { was: "", start: 0, prio: "none", est: 0, labels: [], parent: "", blocked: [], near: [], desc: [], steps: [], links: [], files: [] };

/* How a task hangs together with others. The other side of each link is worked out, so the two never disagree. */
export const partsOf = t => tasks.filter(o => o.parent === t.key), waitsFor = t => t.blocked.map(byKey), holdsUp = t => tasks.filter(o => o.blocked.includes(t.key)), nearTo = t => tasks.filter(o => (t.near.includes(o.key) || o.near.includes(t.key)) && !t.blocked.includes(o.key) && !o.blocked.includes(t.key)); // one that waits for the other says it better
export const canHold = (t, o) => o !== t && o.parent !== t.key && !above(t).includes(o); // whether o can become a part of t

/* What you did with tasks, one line for each change: { id, task, made, field, from, to }. In words only when it is shown, and never as HTML. */
let acts = []; const who = id => `<b data-at="${id}">${id === ME ? "you" : esc(people[id][0])}</b>`, q = s => `“${esc(String(s))}”`, isWho = v => Object.hasOwn(team, v), isStatus = v => STATUS.some(s => s[1] === v), said = v => typeof v === "string" && v.length <= 300, dept = id => team[id].depts[0];
const DID = { // what a change is called, what kind it is, and what its values have to be
  status: [(f, t) => t === "done" ? "marked a task as completed" : f === "done" ? "reopened a task" : `moved a task to ${statusName(t)}`, isStatus], who: [(f, t) => `handed a task to ${who(t)}${dept(f) === dept(t) ? "" : `, in ${dept(t)}`}`, isWho],
  due: [(f, t) => `moved a task to ${fmt(t)}`, aDay], start: [(f, t) => t ? `set the start of a task to ${fmt(t)}` : "took the start date off a task", v => v === 0 || aDay(v)], title: [f => `renamed a task, before ${q(f)}`, said], desc: [() => "changed the description of a task", v => v === 0],
  project: [(f, t) => `moved a task to ${esc(t)}`, v => PROJECTS.some(p => p.name === v)], dept: [(f, t) => `moved a task to the ${esc(t)} department`, oneOf(DEPTS)], prio: [(f, t) => `changed the priority from ${prioName(f)} to ${prioName(t)}`, RIGHT.prio], est: [(f, t) => t ? `set the estimate to ${points(t)}` : "took the estimate off a task", RIGHT.est],
  labels: [(f, t) => t ? `added the label ${q(t)}` : `took off the label ${q(f)}`, said], parent: [(f, t, k) => t ? `made ${k} a sub-task of ${t}` : `took ${k} out of ${f}`, RIGHT.parent], blocked: [(f, t, k) => t ? `noted that ${k} waits for ${t}` : `noted that ${k} no longer waits for ${f}`, RIGHT.parent], near: [(f, t, k) => t ? `linked ${k} to ${t}` : `took the link from ${k} to ${f} away`, RIGHT.parent],
  step: [(f, t) => t ? f ? `changed a checklist item to ${q(t)}` : `added ${q(t)} to the checklist` : `took ${q(f)} off the checklist`, said], ticked: [(f, t) => t ? `ticked ${q(t)}` : `unticked ${q(f)}`, said], links: [(f, t) => t ? `added the link ${q(t)}` : `removed the link ${q(f)}`, said], files: [(f, t) => t ? `attached ${q(t)}` : `removed the file ${q(f)}`, said]
};
const isAct = a => anId(a) && isTime(a.made) && aKey(a.task) && Object.hasOwn(DID, a.field) && DID[a.field][1](a.from) && DID[a.field][1](a.to);
const kindOf = a => a.field === "status" && a.to === "done" ? "done" : a.field === "files" ? "file" : "changed";
function note(a) { a.kept = put(`log.${a.id}`, { task: a.task, made: a.made, field: a.field, from: a.from, to: a.to }); acts.push(a); }
const forget = ids => { for (const id of ids) drop(`log.${id}`); acts = acts.filter(a => !ids.includes(a.id)); };


/* Puts together what the team said, what is stored and what only this tab has. Runs at the start, after every change here, and after one in another tab. */
const ears = []; export const onTalk = f => ears.push(f), redraw = () => { for (const f of ears) f(true); }; // f(elsewhere): tasks, comments, reactions or notifications changed; elsewhere: in another tab, or by the assistant, which calls redraw()
let last = "";
export function gather(elsewhere = false) {
  const stored = load(), here = r => ({ ...r, task: byKey(r.task)?.id, kept: true }), known = r => r.task;
  sortTasks(stored.tasks); acts = [...stored.acts.filter(a => isAct(a) && byKey(a.task)).map(a => ({ ...a, kept: true })), ...acts.filter(a => !a.kept && byKey(a.task) && !stored.acts.some(s => s.id === a.id))].sort((a, b) => a.made - b.made || a.id - b.id);
  const lost = new Set([...stored.deleted, ...deleted.filter(d => !d.kept)].map(d => d.id)), gone = c => lost.has(c.id) || lost.has(c.parent); marks = stored.marks;
  for (const c of stored.comments) if (gone(c)) drop(`comment.${c.id}`); // another tab saved it while this one deleted it
  const all = new Map(stored.comments.map(here).filter(known).map(c => [c.id, c]));
  for (const c of own) if (!c.kept && !gone(c) && !(all.get(c.id)?.edited > c.edited)) { c.kept = store("comment", c); all.set(c.id, c); }
  const mine = deleted.filter(d => !d.kept && !stored.deleted.some(s => s.id === d.id)); for (const d of mine) d.kept = store("deleted", d);
  deleted = [...stored.deleted.map(here).filter(known), ...mine];
  own = [...all.values()].filter(c => !gone(c)).sort((a, b) => a.made - b.made);
  own = own.filter(c => !c.parent || [...samples, ...own].some(p => p.id === c.parent));
  comments.splice(0, Infinity, ...samples.map(c => { // "12 min ago" stays that way, unless you answered it before that
    const first = own.find(r => r.parent === (c.parent || c.id))?.made; return { ...c, made: first && ago(c) < Date.now() - first ? first - 6e4 : 0 };
  }), ...own.map(c => ({ ...c, who: ME, reactions: {} })));
  for (const c of comments) c.reactions = Object.fromEntries(Object.entries(c.reactions).map(([e, who]) => [e, [...who]]));
  for (const name of [...marks, ...flags].sort()) { const [, id, emoji] = name.match(/^react\.(\d+)\.(.+)$/) || [], c = id && emojiName(emoji) && comments.find(c => c.id === +id); if (c && !c.reactions[emoji]?.includes(ME)) (c.reactions[emoji] ||= []).push(ME); }
  for (const f of [...feed, ...earlier]) if (f.comment) f.made = comments.find(c => c.id === f.comment).made;
  const now = JSON.stringify([comments, deleted, [...marks], tasks, acts]); if (elsewhere && now === last) return; last = now;
  for (const f of ears) f(elsewhere);
  wake();
}
addEventListener("storage", e => { if (e.storageArea === localStorage && isKept(e.key)) gather(true); });

/* Your own lines in the Activity are not kept: they follow from your comments, your changes and the tasks you created, so they always agree. */
const line = ({ id, task, ...rest }) => { const t = tasks.find(t => t.id === task); return { id, who: ME, project: t.project, meta: t.title, at: "Just now", task, ...rest, text: `<b>You</b> ${rest.text}` }; };
const lines = () => [...own.map(c => [c, `c${c.id}`, c.parent ? "replied to a comment" : "added a new comment", c.id]), ...deleted.map(d => [d, `d${d.id}`, `deleted a ${d.reply ? "reply" : "comment"}`])]
  .map(([{ task, made }, id, text, comment]) => line({ id, kind: "comment", text, meta: `On “${tasks.find(t => t.id === task).title}”`, made, task, comment }))
  .concat([...acts].reverse().map(a => line({ id: `l${a.id}`, kind: kindOf(a), text: DID[a.field][0](a.from, a.to, a.task), made: a.made, task: byKey(a.task).id, act: a })), tasks.filter(t => t.made).map(t => line({ id: `n${t.id}`, kind: "created", text: "created a task", meta: `${t.title} · ${t.project}`, made: t.made, task: t.id })));
export const recent = () => newest([...lines(), ...feed]), story = () => newest([...lines(), ...feed, ...earlier]);
/* All that happened to one task. For a sample also what work.js says of it, unless a line above does already. */
export function historyOf(t) {
  const about = f => f.task === t.id || f.act && [f.act.from, f.act.to].includes(t.key) && /^(parent|blocked|near)$/.test(f.act.field), lines = story().filter(about); if (t.made) return lines;
  const start = START_AS.get(t.key), w = WORK[start.title], told = lines.filter(f => !f.made).map(f => f.text), past = [];
  const tell = (n, who, kind, text, rank) => { text = `<b>${who === ME ? "You" : esc(people[who][0])}</b> ${text}`; if (n && !told.includes(text)) past.push({ id: `w${t.id}-${past.length}`, who, kind, project: t.project, text, meta: t.title, at: n === TODAY - 1 ? "Yesterday" : fmt(n), made: 0, task: t.id, n, rank }); };
  const value = (field, v) => field === "due" ? day(v) : v; tell(start.on, start.by, "created", "created a task", 0);
  for (const [d, who, field, from, to] of w.log || []) tell(at(d), who, "changed", DID[field][0](value(field, from), value(field, to), t.key), 1);
  tell(start.start, start.who, "changed", "moved a task to In progress", 2); if (w.review) tell(at(w.review), start.who, "changed", "moved a task to In review", 3); if (start.status === "done") tell(start.due, start.who, "done", "marked a task as completed", 4);
  return newest([...lines, ...past.sort((a, b) => b.n - a.n || b.rank - a.rank)]);
}

export function addComment(t, body, parent = 0) {
  const c = { id: fresh(), task: t.id, made: Date.now(), edited: 0, body, parent, kept: false }; own.push(c); gather(); return c;
}
export function editComment({ id }, body) {
  const c = own.find(c => c.id === id), files = filesOf(body).map(f => f.file); discard(filesOf(c.body).map(f => f.file).filter(f => !files.includes(f))); Object.assign(c, { body, edited: Date.now(), kept: false }); if (!mentions(c)) mark(`read.c${id}`, false); gather(); // mentioned again, it is news again
}
export function removeComment({ id }) { // with its replies. The Activity keeps that it happened, not what it said
  const c = own.find(c => c.id === id);
  for (const r of own.filter(r => r === c || r.parent === id)) {
    drop(`comment.${r.id}`); discard(filesOf(r.body).map(f => f.file));
    for (const name of [...marks, ...flags]) if (name.startsWith(`react.${r.id}.`) || new RegExp(`^(read|unread|archive|snooze)\\.c${r.id}(\\.|$)`).test(name)) mark(name, false);
  }
  deleted.push({ id, task: c.task, made: Date.now(), reply: !!c.parent, kept: false }); gather();
}
export function react(c, emoji) { // on or off; answers which
  const name = `react.${c.id}.${emoji}`, on = !marked(name); mark(name, on); gather(); return on;
}

/* Notifications: what is due or starting, comments that mention you (also your own, so it can be tried here), replies to you, other comments on
   your tasks, and reactions to what you said. Kinds that are turned off in the settings are left out, and there again once turned on. What you did with one is kept as marks: read or unread, archived, and snoozed until when. */
export const notes = [
  { id: "due-HAR-6", kind: "due", who: "MN", text: "<b>Draft the delivery plan for Harlow</b> is due today", at: "1h ago", task: 1 },
  { id: "starts-AUT", kind: "due", who: "HL", text: "<b>Webinar campaign</b> starts tomorrow", at: "Yesterday", bar: "3-2" }
];
export const NOTES = [["Mentions", "mention"], ["Replies", "reply"], ["Comments", "comment"], ["Reactions", "reaction"], ["Reminders", "due"], ["Requests", "request"]];
export const SEEN = ["starts-AUT", "c101", "c102", "c103", "c108", "c109", "r106-QP"], mentions = c => c.body.some(b => b.k !== "quote" && b.of.some(l => l.some(p => p.at === ME)));
/* text: all of it. by and rest: the person it starts with, and what comes after, so the name can be a link of its own. */
function news(c) {
  const t = tasks.find(t => t.id === c.task), on = `<b>${esc(t.title)}</b>`, who = id => `<b>${id === ME ? "You" : esc(people[id][0])}</b>`, about = { task: c.task, comment: c.id, body: c.body };
  const kind = mentions(c) ? "mention" : c.who === ME ? "" : comments.find(p => p.id === c.parent)?.who === ME ? "reply" : t.who === ME ? "comment" : "";
  const rest = { mention: `mentioned ${c.who === ME ? "yourself" : "you"} in ${c.parent ? "a reply on " : ""}${on}`, reply: `replied to you on ${on}`, comment: `${c.parent ? "replied" : "commented"} on ${on}` }[kind];
  return [...kind ? [{ ...about, id: `c${c.id}`, kind, who: c.who, at: c.at, made: c.made, by: c.who, rest, text: `${who(c.who)} ${rest}` }] : [],
    ...c.who === ME ? Object.entries(c.felt || {}).map(([id, at]) => { const rest = `reacted ${Object.keys(c.reactions).filter(e => c.reactions[e].includes(id)).join(" ")} to your comment on ${on}`; return { ...about, id: `r${c.id}-${id}`, kind: "reaction", who: id, at, made: 0, by: id, rest, text: `${who(id)} ${rest}` }; }) : []];
}
/* What other files add: notifications of their own, and how to take back a change they noted as { sync: { kind, … } }. */
export const extra = { notes: [], revert: {} };
const snoozes = id => [...marks, ...flags].filter(m => m.startsWith(`snooze.${id}.`));
export const inbox = () => newest([...comments.flatMap(news), ...notes, ...extra.notes.flatMap(f => f())]).filter(n => !me.off.includes(n.kind)).map(n => ({ ...n, unread: marked(`unread.${n.id}`) || !SEEN.includes(n.id) && !marked(`read.${n.id}`),
  archived: marked(`archive.${n.id}`), until: Math.max(0, ...snoozes(n.id).map(m => +m.split(".").pop()).filter(t => t > Date.now())) }));
export const isHere = n => !n.archived && !n.until; // not put away: only these count as unread
const sort = (n, { unread = n.unread, archived = n.archived, until = n.until }) => {
  const set = (name, on) => { if (marked(name) !== !!on) mark(name, on); };
  set(`read.${n.id}`, !unread && !SEEN.includes(n.id)); set(`unread.${n.id}`, unread && SEEN.includes(n.id)); set(`archive.${n.id}`, archived);
  if (until !== n.until) { for (const m of snoozes(n.id)) mark(m, false); if (until) set(`snooze.${n.id}.${until}`, true); }
};
export function markRead(...list) { for (const n of list) if (n.unread) sort(n, { unread: false }); gather(); }
export function settle(n, next) { sort(n, next); gather(); return { note: n.id, was: { unread: n.unread, archived: n.archived, until: n.until } }; } // the last: for revert()
/* A snoozed one comes back by itself while a page is open. */
let alarm = 0;
function wake() {
  clearTimeout(alarm); const next = Math.min(...inbox().map(n => n.until || Infinity));
  if (next < Infinity) alarm = setTimeout(() => { for (const f of ears) f(false); wake(); }, Math.min(next - Date.now() + 50, 2 ** 31 - 1));
}
/* A real moment, in words, as a day of the demo; and the other way round. */
const midnight = n => new Date(n).setHours(0, 0, 0, 0);
export const moment = n => `${dated(TODAY + Math.round((midnight(n) - midnight(Date.now())) / DAY))}, ${new Date(n).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
export const momentOf = (n, time) => { const d = new Date(midnight(Date.now())); d.setDate(d.getDate() + n - TODAY); d.setHours(...time.split(":")); return +d; };
/* What your changes add to today on the Overview's chart. */
export const activity = { get done() { return acts.filter(a => a.field === "status" && Date.now() - a.made < DAY).reduce((n, a) => n + (a.to === "done") - (a.from === "done"), 0); }, get created() { return tasks.filter(t => Date.now() - t.made < DAY).length; } };

/* Every change to a task goes through here, so each page counts, logs, keeps and undoes it the same way. Both answer a note of what to take back,
   as plain data: revert() does that, on this page or on the next one. */
const inOne = (a, b, name = x => x) => [...b.filter(x => !a.some(y => same(x, y))).map(x => ["", name(x)]), ...a.filter(x => !b.some(y => same(x, y))).map(x => [name(x), ""])]; // what is new in a list, and what is gone from it
function changes(k, a, b) {
  if (k === "desc") return [[k, 0, 0]]; if (k === "labels" || k === "blocked" || k === "near") return inOne(a, b).map(c => [k, ...c]);
  if (k === "links" || k === "files") return inOne(a, b, x => clean(x.name, 200)).map(c => [k, ...c]); if (k !== "steps") return k === "was" ? [] : [[k, a, b]];
  return [...inOne(a.map(s => s.id), b.map(s => s.id), id => (b.find(s => s.id === id) || a.find(s => s.id === id)).t).map(c => ["step", ...c]), ...b.flatMap(s => { const o = a.find(o => o.id === s.id); return !o ? [] : [...o.t !== s.t ? [["step", o.t, s.t]] : [], ...o.done !== s.done ? [["ticked", s.done ? "" : s.t, s.done ? s.t : ""]] : []]; })];
}
export function change(t, next) {
  next = { ...next }; if (next.who && next.who !== t.who && !next.dept && !team[next.who].depts.includes(t.dept)) next.dept = dept(next.who); // it goes along to their department
  if (next.status === "done" && !isDone(t)) next.was = t.status; // unticking it goes back to where it was
  const keys = Object.keys(next).filter(k => !same(t[k], next[k])), before = structuredClone(Object.fromEntries(keys.map(k => [k, t[k]]))), logs = [], gone = [], now = Date.now(); Object.assign(t, next); hold(t);
  for (const k of keys) for (const [field, from, to] of k === "dept" && keys.includes("who") ? [] : changes(k, before[k], t[k])) {
    const last = acts.filter(a => a.task === t.key).at(-1), again = last && now - last.made < 36e5 && last.field === field && (field === "desc" || field === "ticked" && last.from === to && last.to === from); // the same text once more, or a tick taken back: one line, or none
    if (again) { gone.push(last); forget([last.id]); if (field === "ticked") continue; }
    const a = { id: fresh(), task: t.key, made: now, field, from, to }; note(a); logs.push(a.id);
  }
  gather(); return { task: t.id, before, logs, gone, entry: logs.length ? `l${logs[0]}` : "" };
}
export function addTask(title, project, due, status = "todo", more = {}) {
  const { code } = PROJECTS.find(p => p.name === project), n = next(code, Math.max(0, ...tasks.filter(t => t.key.startsWith(code)).map(t => +t.key.slice(4)))), made = Date.now();
  const t = Object.assign(new Task(), structuredClone(BLANK), { id: fresh(), key: `${code}-${n}`, due, title: clean(title, 80), project, who: ME, by: ME, dept: dept(ME), status, on: TODAY, made, ...more }); tasks.push(t); hold(t); gather();
  return [t, { task: t.id, made: true, entry: `n${t.id}` }];
}
/* Takes away a task that was created here, with all that is about it. Its key is never given to another one. */
export function removeTask(t) {
  for (const c of own.filter(c => c.task === t.id)) removeComment(c); for (const d of deleted.filter(d => d.task === t.id)) drop(`deleted.${d.id}`); deleted = deleted.filter(d => d.task !== t.id);
  for (const o of tasks) if (o.parent === t.key || o.blocked.includes(t.key) || o.near.includes(t.key)) { Object.assign(o, { parent: o.parent === t.key ? "" : o.parent, blocked: o.blocked.filter(k => k !== t.key), near: o.near.filter(k => k !== t.key) }); hold(o); }
  forget(acts.filter(a => a.task === t.key || /^(parent|blocked|near)$/.test(a.field) && [a.from, a.to].includes(t.key)).map(a => a.id)); discard([...t.files, ...filesOf(t.desc)].map(f => f.file)); loose.delete(t.key); drop(`task.${t.key}`); tasks.splice(tasks.indexOf(t), 1); gather();
}
export function revert({ task, made, before, logs = [], gone = [], bar, from, to, label, pct, note: noted, was, sync }) {
  if (sync) { extra.revert[sync.kind]?.(sync); return; }
  if (noted) { const n = inbox().find(n => n.id === noted); if (n) settle(n, was); return; }
  if (bar) { const b = allBars.find(b => b.id === bar); Object.assign(b, { from, to }); if (label) { b.label = label; b.project.pct = pct; } return; }
  const t = tasks.find(t => t.id === task); if (!t) return; // deleted since, or in another tab
  if (made) { removeTask(t); return; }
  Object.assign(t, structuredClone(before)); hold(t); forget(logs); for (const a of gone) note(a); acts.sort((a, b) => a.made - b.made); gather();
}
export const undos = []; // what Ctrl+Z can take back, newest last: { text, what, left }. left: how long its toast still has

const KEY = "tasklane.data", V = 3; let saved = null; try { saved = JSON.parse(sessionStorage.getItem(KEY)); } catch {}
if (saved?.v === V) { // a tab left open since an earlier version starts again
  if (saved.me) { takeMe(saved.me); meKept = put("me", me); } Object.assign(drafts, saved.drafts); undos.push(...saved.undos || []);
  for (const [key, r] of saved.loose) if (!put(`task.${key}`, r)) loose.set(key, r); acts = saved.acts; for (const a of acts.splice(0)) note(a);
  own = saved.own; deleted = saved.deleted; for (const name of saved.flags) flags.add(name);
  PROJECTS.forEach((p, i) => p.pct = saved.pct[i]); allBars.forEach((b, i) => Object.assign(b, saved.bars[i]));
}
gather();
tidy(new Set([...load().comments.map(c => c.body), ...own.map(c => c.body), ...Object.values(drafts).filter(Array.isArray), ...tasks.map(t => t.desc)].flatMap(filesOf).concat(tasks.flatMap(t => t.files), undos.flatMap(u => u.what?.before?.files || [])).map(f => f.file)));
let old = false;
addEventListener("pagehide", e => {
  if (old) { e.stopImmediatePropagation(); return; } // nothing from it goes along, here or in the scripts after this one
  try { sessionStorage.setItem(KEY, JSON.stringify({
  v: V, me: meKept ? undefined : me, loose: [...loose], acts: acts.filter(a => !a.kept), own: own.filter(c => !c.kept), deleted: deleted.filter(d => !d.kept), flags: [...flags], drafts, undos: undos.map(({ text, what, left }) => ({ text, what, left: left?.() })), pct: PROJECTS.map(p => p.pct), bars: allBars.map(({ from, to, label }) => ({ from, to, label }))
  })); } catch {}
});
addEventListener("pageshow", e => { if (e.persisted) { old = true; location.reload(); } }); // a page brought back whole by the Back button would show old data
