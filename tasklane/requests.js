/* What one department asks of another. The department that is asked accepts or declines, gives it to someone and says how far it is; the one that asks can
   change or withdraw it. A request can point to a task and to a deal. Kept in this browser: see shelf.js. The samples are invented, as everything here is. */
import { ME, DEPTS, team, people, esc, byKey, day, TODAY, FIRST, LAST, SEEN, extra, gather, removeTask, addTask } from "./data.js";
import { clean, next, isTime } from "./kept.js";
import { shelf, cleanText } from "./shelf.js";

/* Name, key. */
export const STATES = [["Waiting", "waiting"], ["Accepted", "accepted"], ["In progress", "progress"], ["Done", "done"], ["Declined", "declined"], ["Withdrawn", "withdrawn"]];
export const stateName = key => STATES.find(s => s[1] === key)[0];
/* The deals a request can be about. Each has its project here. */
export const DEALS = [
  { id: "harlow", name: "Harlow Retail: Salesforce CRM", project: "Harlow Retail CRM" },
  { id: "brightwater", name: "Brightwater Clinics: Google Workspace", project: "Brightwater Clinics" },
  { id: "orchard", name: "Orchard Foods: Oracle NetSuite", project: "Orchard Foods ERP" }
];
export const dealOf = r => DEALS.find(d => d.id === r.deal), taskOf = r => r.task && byKey(r.task);
export const LONG = { title: 80, why: 1000, note: 300 };
export const myDepts = () => team[ME].depts, membersOf = dept => Object.keys(team).filter(id => team[id].depts.includes(dept));

/* log: what happened to it, oldest first: { who, did, at or made, to, note }. */
const ask = (id, by, from, to, title, why, due, status, who, task, deal, log) => ({ id, by, from, to, title, why, due: day(`2026-${due}`), status, who, task, deal, log: log.map(([who, did, at, more]) => ({ who, did, at, made: 0, ...more })) });
const samples = [
  ask(1, "DV", "Sales", "Pre-sales solutions", "Join the Harlow call about license costs", "Harlow’s finance lead asks why 45 sales and 75 service licenses are enough for them.\nThirty minutes on Tuesday. You know the numbers better than I do.", "10-20", "waiting", "", "HAR-5", "harlow", [["DV", "asked", "25 min ago"]]),
  ask(2, "HL", "Marketing", "Pre-sales solutions", "Check the product claims on the landing page", "Both versions say what the assistant can do on its own. Is every sentence true today?", "10-21", "progress", "MN", "AUT-4", "", [["HL", "asked", "Oct 13"], ["NR", "accepted", "Oct 13"], ["NR", "assigned", "Oct 13", { to: "MN" }], ["MN", "progress", "Yesterday"]]),
  ask(3, "MN", "Pre-sales solutions", "Finance", "Confirm the first-year price for Harlow", "With the 18% discount it is $206,760: $145,960 for licenses and $60,800 for delivery. Please confirm it before the proposal goes out.", "10-16", "accepted", "SB", "HAR-4", "harlow", [["MN", "asked", "Yesterday"], ["SB", "accepted", "3h ago"]]),
  ask(4, "MN", "Pre-sales solutions", "Partner management", "Ask AWS for demo credits", "We pay for the demo of the Support Assistant ourselves. Can AWS cover it until the pilot starts?", "10-30", "declined", "", "SUP-9", "", [["MN", "asked", "Oct 12"], ["QP", "declined", "Yesterday", { note: "AWS only gives credits once our listing is live. Ask again when SUP-9 is done." }]]),
  ask(5, "TA", "Delivery", "Customer success", "Find a training day with the Brightwater clinics", "All clinic managers have to be there. Half a day is enough.", "10-28", "progress", "LH", "BRI-6", "brightwater", [["TA", "asked", "Oct 12"], ["LH", "accepted", "Oct 13"], ["LH", "progress", "5h ago"]]),
  ask(6, "LH", "Customer success", "Delivery", "Fix sign-in on the shared front desk computers", "At the pilot clinic three people share one computer, and the second one cannot sign in.", "10-16", "waiting", "", "BRI-2", "brightwater", [["LH", "asked", "5h ago"]]),
  ask(7, "SB", "Finance", "Sales", "Send the list of Q3 deals with their vendors", "I cannot match the vendor rebates without it. The deal number and the vendor are enough.", "10-14", "accepted", "DV", "PAR-5", "", [["SB", "asked", "Oct 9"], ["DV", "accepted", "Oct 12"]]),
  ask(8, "DV", "Sales", "Marketing", "One page about the Support Assistant for sales calls", "What it does, what it costs, and one picture.", "10-09", "done", "HL", "SUP-6", "", [["DV", "asked", "Sep 29"], ["HL", "accepted", "Sep 30"], ["HL", "done", "Oct 9"]]),
  ask(9, "QP", "Partner management", "Delivery", "Say who could take a Google Cloud exam", "Four more exams would bring us one level up. I need names, not a promise.", "10-23", "waiting", "", "PAR-6", "", [["QP", "asked", "Yesterday"]]),
  ask(10, "NR", "Delivery", "Finance", "Check which customer fields the invoices need", "The NetSuite import drops empty fields. Which ones must never be empty?", "10-22", "progress", "SB", "ORC-2", "orchard", [["NR", "asked", "Oct 12"], ["SB", "accepted", "Oct 13"], ["SB", "progress", "Yesterday"]])
];
SEEN.push("q2-0", "q2-2");

const DID = { asked: "asked for this", accepted: "accepted it", declined: "declined it", withdrawn: "withdrew it", waiting: "asked again", progress: "started on it", done: "marked it as done", assigned: "handed it to", edited: "changed what is asked for", freed: "gave it back to the department", task: "changed the task it is about", deal: "changed the deal it is about" };
const isWho = v => typeof v === "string" && Object.hasOwn(team, v), text = (v, most) => typeof v === "string" ? cleanText(v, most) : "";
const isEntry = e => isWho(e?.who) && Object.hasOwn(DID, e.did) && (isTime(e.made) || typeof e.at === "string" && e.at.length < 20) && (e.did !== "assigned" || isWho(e.to));
function right(r, sample) {
  const title = clean(String(r.title ?? ""), LONG.title), { by, from, to } = sample || r;
  if (!title || !isWho(by) || !DEPTS.includes(from) || !DEPTS.includes(to) || from === to || !Number.isInteger(r.due) || r.due < FIRST || r.due > LAST || !STATES.some(s => s[1] === r.status) || !Array.isArray(r.log) || !r.log.length || r.log.length > 500 || !r.log.every(isEntry)) return null;
  return { id: r.id, by, from, to, title, why: text(r.why, LONG.why), due: r.due, status: r.status, who: isWho(r.who) ? r.who : "", task: /^[A-Z]{3}-\d{1,6}$/.test(r.task) ? r.task : "", deal: DEALS.some(d => d.id === r.deal) ? r.deal : "",
    log: r.log.map(e => ({ who: e.who, did: e.did, at: typeof e.at === "string" ? e.at : "", made: isTime(e.made) ? e.made : 0, ...e.did === "assigned" && { to: e.to }, ...e.note && { note: text(e.note, LONG.note) } })) };
}
const book = shelf("request", samples, right);

export const requests = () => book.list(), request = id => book.find(id), keyOf = r => `REQ-${r.id}`;
export const isOpen = r => ["waiting", "accepted", "progress"].includes(r.status), isLate = r => isOpen(r) && r.due < TODAY;
export const isAsked = r => myDepts().includes(r.to), isAsking = r => r.by === ME || myDepts().includes(r.from); // which side of it you are on
export const lastOf = r => r.log.at(-1), asksOf = t => requests().filter(r => r.task === t.key);
/* In words, for its history. */
export const didIt = e => `${DID[e.did]}${e.did === "assigned" ? ` ${e.to === ME ? "you" : people[e.to][0]}` : ""}`;

/* Every change answers a note of what to take back, for revert() in data.js. */
const now = (did, more) => ({ who: ME, did, at: "", made: Date.now(), ...more });
export function change(r, next, did, more) {
  const before = structuredClone(r); book.save({ ...r, ...next, log: [...r.log, now(did, more)] }); return { sync: { kind: "request", id: r.id, before } };
}
export function addRequest({ from, to, title, why, due, who = "", task = "", deal = "" }) {
  const id = next("REQ", Math.max(...requests().map(r => r.id))); book.save({ id, by: ME, from, to, title: clean(title, LONG.title), why: cleanText(why, LONG.why), due, status: "waiting", who, task, deal, log: [now("asked")] });
  return [request(id), { sync: { kind: "request", id, before: null } }];
}
/* The task that does what was asked, for the person who has the request. */
export function taskFor(r, project) {
  const why = r.why ? r.why.split("\n").filter(Boolean).map(t => [{ t }]) : [], [t] = addTask(r.title, project, Math.max(TODAY, r.due), "todo", { who: r.who || ME, dept: r.to, desc: why.length ? [{ k: "p", of: why }] : [] });
  const what = change(r, { task: t.key }, "task"); what.sync.made = t.key; return [t, what];
}
extra.revert.request = ({ id, before, made }) => { if (before) book.save(before); else book.remove(id); const t = made && byKey(made); if (t) removeTask(t); };

/* For the Inbox: a request to your department, one that was handed to you, and what became of yours. */
const TELLS = { accepted: "accepted your request", declined: "declined your request", progress: "started on your request", done: "finished your request" };
extra.notes.push(() => requests().flatMap(r => r.log.flatMap((e, i) => {
  if (e.who === ME) return []; const what = `<b>${esc(r.title)}</b>`;
  const rest = e.did === "assigned" ? e.to === ME && `handed you the request ${what}` : TELLS[e.did] ? r.by === ME && `${TELLS[e.did]} ${what}` : { asked: `asked ${esc(r.to)} for something: ${what}`, waiting: `asked ${esc(r.to)} again: ${what}`, withdrawn: `withdrew the request ${what}` }[e.did];
  if (!rest || !TELLS[e.did] && e.did !== "assigned" && !isAsked(r)) return []; const say = e.note || (e.did === "asked" ? r.why : "");
  return [{ id: `q${r.id}-${i}`, kind: "request", who: e.who, by: e.who, at: e.at, made: e.made, request: r.id, rest, text: `<b>${esc(people[e.who][0])}</b> ${rest}`, ...say && { body: [{ k: "p", of: [[{ t: say.replace(/\n/g, " ") }]] }] } }];
})));
gather();
