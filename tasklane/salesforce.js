/* A made-up Salesforce for the Work log. SIMULATED: there is no network here, no real Salesforce and no Slack. The clients, deals, record numbers, fields and
   numbers are invented, and so is which department counts what. "Filing" writes a line into this browser and nothing else.
     tasklane.filed.<entry>.<n>   { v, by, role, at, dept, state, why, record, stat, value, from, to, cells, said }
   One line for each attempt to file an entry of the Work log, n = 1, 2, …; it is never changed or removed. The newest one that was filed counts, so a correction
   is a line of its own. A field's value is worked out from what it started with and these lines. */
import { ME, tasks, team, DEPTS } from "./data.js";
import { put, clean, isTime } from "./kept.js";
import { can, role, ROLES } from "./roles.js";

/* What an entry can be about. Each belongs to a project of the demo, which decides who may file to it: see mayFile(). words: how people write it. */
export const RECORDS = [
  { id: "harlow", kind: "deal", name: "Harlow Retail", object: "Opportunity", no: "OPP-1042", project: "Harlow Retail CRM", words: "harlow" },
  { id: "brightwater", kind: "deal", name: "Brightwater Clinics", object: "Opportunity", no: "OPP-1037", project: "Brightwater Clinics", words: "brightwater" },
  { id: "orchard", kind: "deal", name: "Orchard Foods", object: "Opportunity", no: "OPP-1029", project: "Orchard Foods ERP", words: "orchard" },
  { id: "tidewater", kind: "deal", name: "Tidewater Travel", object: "Opportunity", no: "OPP-1051", project: "Support Assistant", words: "tidewater" },
  { id: "kestrel", kind: "deal", name: "Kestrel Insurance", object: "Opportunity", no: "OPP-1052", project: "Support Assistant", words: "kestrel", busy: true },
  { id: "aws", kind: "partner", name: "AWS", object: "Partner", no: "PRT-011", project: "Partner renewals", words: "aws|amazon" },
  { id: "google", kind: "partner", name: "Google Cloud", object: "Partner", no: "PRT-012", project: "Partner renewals", words: "google(?: cloud)?" },
  { id: "oracle", kind: "partner", name: "Oracle", object: "Partner", no: "PRT-013", project: "Partner renewals", words: "oracle|netsuite" },
  { id: "salesforce", kind: "partner", name: "Salesforce", object: "Partner", no: "PRT-014", project: "Partner renewals", words: "salesforce" },
  { id: "webinar", kind: "campaign", name: "Support Assistant webinar", object: "Campaign", no: "CMP-207", project: "Autumn campaign", words: "webinar" },
  { id: "yearend", kind: "campaign", name: "Year-end offer", object: "Campaign", no: "CMP-208", project: "Autumn campaign", words: "year-? ?end" }
];
/* The statistics of each department. mode: "add" counts up, "set" replaces. each: an entry without a number counts as one, such as a meeting.
   secret: only for those who may see margins. words: what tells that an entry is about it. start: what each record begins with; the rest with 0. */
export const STATS = [
  { id: "meetings", dept: "Sales", name: "Client meetings held", kind: "deal", unit: "count", mode: "add", each: true, words: "meetings?|met|calls?|called|visit(?:ed|s)?", start: { harlow: 6, brightwater: 4, tidewater: 2, kestrel: 1 } },
  { id: "amount", dept: "Sales", name: "Deal value", kind: "deal", unit: "money", mode: "set", words: "deal value|deal size|amount|quoted?|worth", start: { harlow: 206760, brightwater: 41200, orchard: 96000, tidewater: 18000, kestrel: 22000 } },
  { id: "demos", dept: "Pre-sales solutions", name: "Demos given", kind: "deal", unit: "count", mode: "add", each: true, words: "demos?|demonstrat(?:ed|ion)", start: { harlow: 2, kestrel: 1 } },
  { id: "questions", dept: "Pre-sales solutions", name: "Open technical questions", kind: "deal", unit: "count", mode: "set", words: "(?:open |technical )+questions?", start: { harlow: 5, tidewater: 7 } },
  { id: "effort", dept: "Pre-sales solutions", name: "Pre-sales hours", kind: "deal", unit: "hours", mode: "add", words: "workshops?|hours?|solution design", start: { harlow: 46, brightwater: 12 } },
  { id: "certs", dept: "Partner management", name: "Certifications held", kind: "partner", unit: "count", mode: "add", words: "certifications?|certified|exams?", start: { aws: 9, google: 4, oracle: 6, salesforce: 14 } },
  { id: "registered", dept: "Partner management", name: "Deals registered", kind: "partner", unit: "count", mode: "add", words: "deals? registered|registered|registrations?", start: { aws: 3, salesforce: 5 } },
  { id: "discount", dept: "Partner management", name: "Vendor discount", kind: "partner", unit: "percent", mode: "set", secret: true, words: "discounts?|rebates?", start: { salesforce: 15, oracle: 10 } },
  { id: "delivered", dept: "Delivery", name: "Hours delivered", kind: "deal", unit: "hours", mode: "add", words: "hours?", start: { harlow: 18, brightwater: 64, orchard: 22 } },
  { id: "milestones", dept: "Delivery", name: "Milestones reached", kind: "deal", unit: "count", mode: "add", each: true, words: "milestones?|signed off|go-? ?live", start: { harlow: 1, brightwater: 2 } },
  { id: "score", dept: "Customer success", name: "Satisfaction score", kind: "deal", unit: "score", mode: "set", words: "satisf(?:action|ied)|score|rating", start: { brightwater: 7, tidewater: 8 } },
  { id: "users", dept: "Customer success", name: "Active users", kind: "deal", unit: "count", mode: "set", words: "(?:active )?users?", start: { brightwater: 42, tidewater: 21 } },
  { id: "cases", dept: "Customer success", name: "Open support cases", kind: "deal", unit: "count", mode: "set", words: "(?:support )?cases?|tickets?", start: { harlow: 2, brightwater: 4 } },
  { id: "signups", dept: "Marketing", name: "Registrations", kind: "campaign", unit: "count", mode: "add", words: "registrations?|sign-? ?ups?|signed up", start: { webinar: 118 } },
  { id: "leads", dept: "Marketing", name: "Leads", kind: "campaign", unit: "count", mode: "add", words: "leads?", start: { webinar: 34, yearend: 9 } },
  { id: "spend", dept: "Marketing", name: "Money spent", kind: "campaign", unit: "money", mode: "add", words: "spen[dt]|costs?|ads?", start: { webinar: 2400 } },
  { id: "invoiced", dept: "Finance", name: "Invoiced", kind: "deal", unit: "money", mode: "add", words: "invoiced?|billed", start: { harlow: 15200, brightwater: 12600 } },
  { id: "paid", dept: "Finance", name: "Paid", kind: "deal", unit: "money", mode: "add", words: "paid|payments?|received", start: { harlow: 5600, brightwater: 8400 } },
  { id: "margin", dept: "Finance", name: "Margin", kind: "deal", unit: "percent", mode: "set", secret: true, words: "margins?", start: { harlow: 31, brightwater: 27 } }
];
export const recordOf = id => RECORDS.find(r => r.id === id), statOf = id => STATS.find(s => s.id === id);
export const KIND = { deal: "client", partner: "partner", campaign: "campaign" };
const big = n => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
export const show = (n, s) => s.unit === "money" ? `${n < 0 ? "-" : ""}$${big(Math.abs(n))}` : s.unit === "percent" ? `${big(n)}%` : s.unit === "hours" ? `${big(n)} ${n === 1 ? "hour" : "hours"}` : big(n);
const MOST = { score: 10, percent: 100, hours: 1000, count: 1e6, money: 1e9 };
/* A number someone typed, or null if it is not clearly one that fits. 1,200 and 12.5k are fine; 12.500 could mean two things. */
export function number(text, s) {
  const m = text.trim().toLowerCase().match(/^([$€£]?)\s?(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s?(k|m)?\s?(%|percent|h|hrs?|hours?|usd|dollars?)?$/); if (!m || m[3]?.length === 4 && !m[4] && m[2].length < 4 && m[2] !== "0") return null;
  const [, sign, whole, part = "", big, unit = ""] = m, is = sign || /^(usd|dollar)/.test(unit) ? "money" : /^(%|p)/.test(unit) ? "percent" : unit ? "hours" : ""; if (is && is !== s.unit || sign && sign !== "$") return null;
  const n = +(whole.replace(/,/g, "") + part) * ({ k: 1e3, m: 1e6 }[big] || 1); return n <= MOST[s.unit] && (n > 0 || s.mode === "set") && (s.unit !== "count" || Number.isInteger(n)) ? n : null;
}

/* Who may file: the demo's roles (roles.js), unchanged. You may file for a client, a partner or a campaign if you may change a task of its project, and what is about margins and
   discounts only if you may see those. */
export const mayFile = (record, stat, r = role()) => tasks.some(t => t.project === record.project && can("change", t, r)) && (!stat?.secret || can("margins", tasks.find(t => t.project === record.project), r));

/* ---- what was filed ---- */
const KEY = /^tasklane\.filed\.([\w-]{1,40})\.(\d{1,4})$/, loose = new Map(), ears = []; // loose: what the browser could not store, never treated as filed
export const onFiled = f => ears.push(f); const tell = () => { for (const f of ears) f(); };
const line = s => typeof s === "string" ? clean(s, 300) : "", num = n => Number.isFinite(n);
function read(key) {
  const [, entry, n] = key.match(KEY) || []; if (!entry) return null; let r; try { r = JSON.parse(localStorage.getItem(key)); } catch {} if (r?.v !== 1 || !isTime(r.at) || !["filed", "failed"].includes(r.state) || !DEPTS.includes(r.dept)) return null;
  const record = recordOf(r.record), stat = statOf(r.stat); if (!record || !stat || record.kind !== stat.kind || !num(r.value) || !num(r.from) || !num(r.to) || !Object.hasOwn(team, r.by) || !Object.hasOwn(ROLES, r.role) || !r.cells || typeof r.cells !== "object") return null;
  return { entry, n: +n, by: r.by, role: r.role, at: r.at, dept: r.dept, state: r.state, why: line(r.why), record, stat, value: r.value, from: r.from, to: r.to, said: line(r.said), cells: Object.fromEntries(Object.entries(r.cells).filter(([, v]) => typeof v === "string")) };
}
let all = null; // read once, and again when something changes
export function history() { // newest first
  if (!all) { let keys = []; try { keys = Object.keys(localStorage); } catch {} all = [...keys.map(read).filter(Boolean), ...loose.values()].sort((a, b) => b.at - a.at || b.n - a.n); } return all;
}
addEventListener("storage", e => { if (e.storageArea === localStorage && (e.key === null || KEY.test(e.key))) { all = null; tell(); } });
const newest = list => list.reduce((a, b) => !a || b.n > a.n ? b : a, null);
export const attempts = entry => history().filter(h => h.entry === entry), lastTry = entry => newest(attempts(entry)), filedOf = entry => newest(attempts(entry).filter(h => h.state === "filed"));
/* What a field holds now, with only the newest filing of each entry counted. but: leaves out one entry, to see what it is without it. */
export function valueOf(record, stat, but) {
  const counted = new Map(); for (const h of history()) if (h.state === "filed" && h.entry !== but && !(counted.get(h.entry)?.n > h.n)) counted.set(h.entry, h);
  const here = [...counted.values()].filter(h => h.record === record && h.stat === stat), start = stat.start[record.id] || 0;
  return stat.mode === "add" ? start + here.reduce((n, h) => n + h.value, 0) : here.sort((a, b) => b.at - a.at)[0]?.value ?? start;
}
/* What filing this would do: { from, to, back }. back: what a correction takes back from another field, if it moves. */
export function effect(entry, record, stat, value) {
  const was = filedOf(entry), rest = valueOf(record, stat, entry), moved = was && (was.record !== record || was.stat !== stat);
  return { from: valueOf(record, stat), to: stat.mode === "add" ? rest + value : value, back: moved ? { record: was.record, stat: was.stat, from: valueOf(was.record, was.stat), to: valueOf(was.record, was.stat, entry) } : null };
}
/* Files it, after a yes. after: how many attempts there were when it was shown, so a second yes, here or in another tab, files nothing. Gives back the line, or { no: why not }. */
export function file({ entry, after, dept, record, stat, value, cells, said }) {
  all = null; const tries = attempts(entry), n = tries.length + 1; if (tries.length !== after) return { no: "This entry was filed in the meantime. Nothing was sent twice." };
  if (!mayFile(record, stat)) return { no: "Your role may not file this. Nothing was sent." };
  const { from, to } = effect(entry, record, stat, value), busy = record.busy && !history().some(h => h.record === record); // the simulation's own failure: this record is busy the first time
  const r = { v: 1, by: ME, role: role(), at: Date.now(), dept, state: busy ? "failed" : "filed", why: busy ? `${record.no} was open for editing by someone else.` : "", record: record.id, stat: stat.id, value, from, to: busy ? from : to, cells, said: line(said) };
  if (!put(`filed.${entry}.${n}`, r)) { const why = "This browser could not store it."; loose.set(`${entry}.${n}`, { ...r, entry, n, record, stat, state: "failed", why, to: from }); }
  all = null; tell(); return lastTry(entry);
}
