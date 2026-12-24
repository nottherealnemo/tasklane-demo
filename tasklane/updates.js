/* The short updates departments post on the Sync page, and when you last looked there. kind: "update", "blocked" or "help". from: the department help is
   asked of, or "". task: the key of the task it is about, or "". solved: who said it is, or "". offers: who can help. Kept in this browser: see shelf.js. */
import { ME, DEPTS, team, ago, extra } from "./data.js";
import { put, isTime } from "./kept.js";
import { shelf, cleanText } from "./shelf.js";

export const TYPES = [["Update", "update"], ["Blocked", "blocked"], ["Help needed", "help"]], MOST = 280;
const post = (id, who, dept, at, kind, text, task = "", more) => ({ id, who, dept, at, made: 0, edited: 0, kind, text, from: "", task, solved: "", offers: [], ...more });
const samples = [
  post(1, "TA", "Delivery", "2h ago", "update", "The Harlow estimate is final at 64 days. The delivery plan goes out today.", "HAR-6"),
  post(2, "QP", "Partner management", "3h ago", "blocked", "Salesforce has not approved the 18% for Harlow yet, so the proposal cannot go out. Our call with them is tomorrow.", "PAR-3"),
  post(3, "LH", "Customer success", "5h ago", "help", "Can someone come to the Brightwater pilot clinic for two hours? Sign-in fails on the shared computers and I cannot find out why.", "BRI-2", { from: "Delivery" }),
  post(4, "HL", "Marketing", "7h ago", "update", "The webinar page is up. Invitations go out on October 27.", "AUT-6"),
  post(5, "SB", "Finance", "Yesterday", "blocked", "The Q3 rebates wait for the list of deals from Sales.", "PAR-5"),
  post(6, "DV", "Sales", "Yesterday", "help", "Does anyone know a customer who would speak at the webinar on November 5? Ten minutes, on camera.", "AUT-8", { from: "Customer success" }),
  post(7, "MN", "Pre-sales solutions", "Yesterday", "update", "Two of the five support agents have tested the assistant. The other three follow this week.", "SUP-5"),
  post(8, "NR", "Delivery", "Oct 13", "update", "The list of Orchard’s systems is nearly complete. Only the warehouse is missing.", "ORC-1"),
  post(9, "QP", "Partner management", "Oct 9", "help", "I need the exam results of everyone in Delivery for the certification count.", "PAR-1", { from: "Delivery", solved: "QP", offers: ["TA"] })
];
const isWho = v => typeof v === "string" && Object.hasOwn(team, v);
function right(r, sample) {
  const text = typeof r.text === "string" ? cleanText(r.text, MOST) : "", { who, at, made } = sample || r;
  if (!text || !isWho(who) || !DEPTS.includes(r.dept) || !TYPES.some(t => t[1] === r.kind) || !sample && !isTime(made)) return null;
  return { id: r.id, who, dept: r.dept, at: sample ? at : "", made: sample ? 0 : made, edited: isTime(r.edited) ? r.edited : 0, kind: r.kind, text, from: r.kind === "help" && DEPTS.includes(r.from) && r.from !== r.dept ? r.from : "", task: /^[A-Z]{3}-\d{1,6}$/.test(r.task) ? r.task : "",
    solved: isWho(r.solved) ? r.solved : "", offers: Array.isArray(r.offers) ? [...new Set(r.offers.filter(isWho))] : [] };
}
const wall = shelf("update", samples, right);
export const updates = () => wall.list(), update = id => wall.find(id);
export const needs = kind => updates().filter(u => u.kind === kind && !u.solved).sort((a, b) => ago(a) - ago(b));

export function saveUpdate(u, next) {
  const before = u ? structuredClone(u) : null, id = u?.id || Math.max(Date.now(), ...updates().map(o => o.id + 1));
  wall.save({ ...u || { id, who: ME, at: "", made: Date.now(), edited: 0, from: "", task: "", solved: "", offers: [] }, ...next }); return { sync: { kind: "update", id, before } };
}
export function removeUpdate(u) { wall.remove(u.id); return { sync: { kind: "update", id: u.id, before: structuredClone(u) } }; }

/* Your visits. A visit ends when the page has been closed for half an hour; what happened after the one before this is new. seen: when that was, or 0 for
   someone who was never here, for whom the last 20 hours are new. The team's samples always happened before any real visit. */
const read = name => { try { const n = JSON.parse(localStorage.getItem(`tasklane.sync.${name}`)); return isTime(n) && n <= Date.now() ? n : 0; } catch { return 0; } }, REST = 18e5, FIRST_TIME = 72e6;
let seen = read("seen"); const here = () => put("sync.here", Date.now());
export function arrive() { const last = read("here"); if (last && Date.now() - last > REST) put("sync.seen", seen = last); here(); addEventListener("pagehide", here); }
export const lastVisit = () => seen, isNew = f => f.who !== ME && (f.made ? f.made > (seen || Date.now() - FIRST_TIME) : !seen && ago(f) < FIRST_TIME);
export function caughtUp(n = Date.now()) { const before = seen; seen = n; put("sync.seen", n); return { sync: { kind: "visit", before } }; }
extra.revert.visit = ({ before }) => caughtUp(before);
extra.revert.update = ({ id, before }) => { if (before) wall.save(before); else wall.remove(id); };
