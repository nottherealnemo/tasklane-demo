/* The assistant's part in the Work log: it reads entries, works out which statistic each one feeds, who it is for and how much, and shows what it would send. A script, not a model.
   What it cannot tell it asks, and nothing is filed before a yes. What it understood can be corrected first. Filing itself is made up: see salesforce.js.
   assistant.js asks answer() and starters() from here; whatever is not about the Work log goes on to answers.js. What it offers is kept with the conversation as
     action   { dept, file: [{ id, fix, picks: { stat, record, value }, end: { state, title, text } }] }
   ids and what the person picked, never what it would do: that is worked out anew, from the entry, the numbers and the permission of that moment.
   As everywhere in the demo, the Work log page shows your own log and history whatever the role; the assistant reads and files only what the role allows. */
import { createActionConfirmation } from "../components/action-confirmation/action-confirmation.js";
import { DEPTS, when } from "./data.js";
import { ROLES, role, myDepts } from "./roles.js";
import { answer as others, starters as start } from "./answers.js";
import { RECORDS, STATS, KIND, recordOf, statOf, show, number, mayFile, history, attempts, filedOf, effect, file, onFiled } from "./salesforce.js";
import { sheet, current, picked, said, state, isOpen, isEmpty, ask, onLog } from "./worklog.js";

const flat = s => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").replace(/[’‘]/g, "'").toLowerCase();
const has = (p, words) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, "u").test(p);
const list = a => a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`, many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`, short = (s, most) => s.length > most ? `${s.slice(0, most - 1).trimEnd()}…` : s;

/* ---- reading an entry ---- */
const COUNT = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const VAGUE = "several|some|few|couple|both|many|dozens?|twice", UNSURE = "cancel(?:l?ed)?|postponed|moved|not|no|didn't|planned|plan|booked|scheduled|tomorrow|next (?:week|month)"; // then it is not clear that one took place
const DATED = /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}[:.]\d{2}\s?(?:am|pm)\b|\b\d{1,2}:\d{2}\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2}\b|\b\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b[a-z]{3}-\d+\b/g; // days, times and task numbers are no amounts
/* How much it says, for this statistic: a number, or null if that is not clear. one: it was counted as one, as no number is given. */
function amount(cells, columns, s) {
  const typed = columns.filter(c => c.type === "number" && cells[c.id]?.trim()).map(c => cells[c.id]), all = l => new Set(l).size === 1 && l[0] !== null ? l[0] : null;
  if (typed.length) return { value: all(typed.map(t => number(t, s))) };
  const text = flat(columns.filter(c => c.type === "text").map(c => cells[c.id] || "").join(" . ")).replace(DATED, " ").replace(/\b(two|three|four|five|six|seven|eight|nine|ten)\b/g, w => COUNT[w]);
  if (s.unit === "score") { const m = [...text.matchAll(/(\d+(?:\.\d)?)\s?(?:\/|out of)\s?10\b/g)].map(m => number(m[1], s)); return { value: m.length ? all(m) : null }; }
  const found = [...text.matchAll(/(?<![\d.,-])([$€£]?\s?\d[\d,]*(?:\.\d+)?\s?(?:k|m|%|percent|hrs?|hours?|h|dollars?|usd)?)(?![\p{L}\p{N}%])\s*(\S+(?: \S+)?)?/gu)], fits = found.filter(([, n, next = ""]) => s.unit === "count" ? /^\s*[\d,]+\s*$/.test(n) && new RegExp(`^(?:new |more )?(?:${s.words})`, "u").test(next) : /[^\d.,\s]/.test(n) && number(n, s) !== null);
  if (fits.length) return { value: all(fits.map(m => number(m[1], s))) };
  return s.each && !/\d/.test(text) && !has(text, `${VAGUE}|${UNSURE}`) ? { value: 1, one: true } : { value: null };
}
/* What an entry is about, as far as it says so. named: all the clients it names. */
function read(cells, columns, dept) {
  const text = flat(columns.filter(c => c.type !== "date").map(c => cells[c.id] || "").join(" . ")), own = STATS.filter(s => s.dept === dept), heads = flat(columns.filter(c => c.type !== "date" && cells[c.id]?.trim()).map(c => c.name).join(" . "));
  let fits = own.filter(s => has(text, s.words)); if (!fits.length) fits = own.filter(s => has(heads, s.words)); const stat = fits.length === 1 ? fits[0] : null, kind = (stat || own[0]).kind;
  const named = RECORDS.filter(r => r.kind === kind && has(text, r.words)); return { stat, fits, named, record: named.length === 1 ? named[0] : null, ...stat ? amount(cells, columns, stat) : { value: null } };
}
/* An entry with what the person picked. For one that was filed, what they corrected then still counts, as long as the entry says the same about it. */
function understand(row, columns, dept, picks = {}) {
  const now = read(row.cells, columns, dept), was = filedOf(row.id), then = was && read(was.cells, columns, dept); let { stat, record, value, one } = now;
  if (was) { if (stat === then.stat) stat = was.stat; if (record === then.record) record = was.record; }
  if ("stat" in picks) stat = statOf(picks.stat) || null; if ("record" in picks) record = recordOf(picks.record) || null;
  if (stat !== now.stat && stat) ({ value, one } = amount(row.cells, columns, stat));
  if (was && stat === was.stat && JSON.stringify(amount(was.cells, columns, stat)) === JSON.stringify(amount(row.cells, columns, stat))) { value = was.value; one = false; }
  if ("value" in picks) { value = stat ? number(picks.value, stat) : null; one = false; }
  return { ...now, stat, record, value, one, was };
}
const refused = u => u.stat?.secret && !RECORDS.some(r => r.kind === u.stat.kind && mayFile(r, u.stat)) ? "secret" : u.record ? !mayFile(u.record, u.stat) && "record" : u.named.length && !u.named.some(r => mayFile(r)) || !RECORDS.some(r => r.kind === (u.stat || u.fits[0] || STATS.find(s => s.dept === u.dept)).kind && mayFile(r)) ? "record" : false;
/* What is still missing, as a question, and the fields it is about. */
function question(u) {
  if (!u.stat) return [["stat"], u.fits.length > 1 ? `This could count for ${list(u.fits.map(s => `“${s.name}”`))}. Which one?` : "I can’t tell which statistic this counts for. Which one is it?"];
  const kind = KIND[u.stat.kind]; if (!u.record) return [["record"], u.named.length > 1 ? `It names ${list(u.named.filter(r => mayFile(r)).map(r => r.name))}. Which ${kind} is it for?` : `It names no ${kind} I know. Which one is it for?`];
  if (u.record.kind !== u.stat.kind) return [["record"], `“${u.stat.name}” is counted for a ${kind}. Which ${kind} is it for?`];
  if (u.value === null) return [["value"], { count: `How many? I need a whole number for “${u.stat.name}”.`, money: "How much, in dollars? I can’t read a clear amount.", percent: "What percentage? I can’t read a clear one.", hours: "How many hours? I can’t read a clear number.", score: "Which score, from 0 to 10? I can’t read a clear one." }[u.stat.unit]];
  return null;
}
const typed = u => u.value === null ? "" : u.stat.unit === "money" ? show(u.value, u.stat) : u.stat.unit === "percent" ? `${u.value}%` : String(u.value);
const values = cells => JSON.stringify(Object.values(cells).map(v => v.trim().toLowerCase()).filter(Boolean).sort());
const twin = row => history().some(h => h.entry !== row.id && h.state === "filed" && filedOf(h.entry) === h && values(h.cells) === values(row.cells)); // a copy of one that was filed
const rowOf = (dept, id) => { const s = sheet(dept); return { columns: s.columns, row: s.rows.find(r => r.id === id) }; };

/* ---- answering ---- */
const MOST = 6, FILE = "File my unfiled entries";
export const promptFor = n => n ? `File the ${n === 1 ? "selected entry" : `${n} selected entries`}` : FILE;
const wants = p => /\bunfiled\b/.test(p) || has(p, "file|log|send|submit|put|check|review|read") && has(p, "entry|entries|rows?|work ?log") || has(p, "file|log|send|submit") && /\b(?:to|in|into) salesforce\b/.test(p) && !/\b[a-z]{3}-\d+\b/.test(p);
const asksHistory = p => /\bwhat (?:did|have) i (?:already )?(?:file|filed|send|sent|log|logged)\b|\b(?:filing|filed) history\b|\bwhat was filed\b/.test(p);
const simulated = "This is a simulation: it only writes to this browser, not to Salesforce or Slack.";
export const starters = (v, ...at) => location.pathname.endsWith("/worklog.html") ? [FILE, "What did I file?", ...start(v, ...at).slice(0, 2)] : start(v, ...at);
export function answer(prompt, v, at) {
  const p = flat(prompt).replace(/\s+/g, " ").trim(); return asksHistory(p) ? filedLately() : wants(p) ? offer(has(p, "selected|ticked|these|those")) : others(prompt, v, at);
}
function filedLately() {
  const doing = "Reading what was filed", all = history(), open = all.filter(h => mayFile(h.record, h.stat)), some = open.slice(0, 5), notice = open.length < all.length ? { title: "I left out some entries", body: `As ${ROLES[role()].a} you may not file to all of the fields they went to.` } : undefined;
  if (!some.length) return { doing, text: all.length ? "I can’t show you what was filed." : `Nothing was filed yet. ${simulated}`, notice, follow: [FILE] };
  return { doing, text: `${open.length > some.length ? `The latest ${some.length} of ${open.length}` : `**${many(open.length, "entry", "entries")}**`}, newest first:\n\n${some.map(h => `- ${h.stat.name}, ${h.record.name}: ${h.state === "failed" ? `**failed**. ${h.why}` : `${show(h.from, h.stat)} → ${show(h.to, h.stat)}`} (${when({ made: h.at })})`).join("\n")}\n\nAll of it is on your [Work log](worklog.html#history). ${simulated}`, notice, follow: [FILE] };
}
function offer(selected) {
  const dept = current(), { columns, rows } = sheet(dept), doing = `Reading your ${dept} log`, chosen = selected ? rows.filter(r => picked().includes(r.id) && !isEmpty(r)) : rows.filter(r => isOpen(r, columns));
  if (!chosen.length) return { doing, text: selected ? "No entry with text is ticked. Tick the ones you mean on your [Work log](worklog.html), then ask me again." : `Every entry in your ${dept} log is filed. To correct one, change it in the log, or tick it and ask me to file it.`, follow: selected ? [FILE] : ["What did I file?"] };
  const some = chosen.slice(0, MOST), seen = some.map(row => { const u = { ...understand(row, columns, dept), dept }; return { row, u, no: refused(u), q: question(u) }; }), shut = seen.filter(x => x.no), open = seen.filter(x => !x.no), asks = open.filter(x => x.q), clear = open.length - asks.length;
  ask(dept, asks.map(x => x.row.id), true); ask(dept, seen.filter(x => !asks.includes(x)).map(x => x.row.id), false);
  const secret = shut.some(x => x.no === "secret"), more = chosen.length > some.length ? ` Here are the first ${some.length} of ${chosen.length}; ask again for the rest.` : "";
  return { doing, text: `I read **${many(some.length, "entry", "entries")}** in your ${dept} log.${more} ${[clear && `${clear} ${clear === 1 ? "is" : "are"} clear`, asks.length && `${asks.length} ${asks.length === 1 ? "needs" : "need"} an answer from you`, shut.length && `${shut.length} ${shut.length === 1 ? "is" : "are"} not open to your role`].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1")}.${open.length ? " Correct what I got wrong. Nothing is filed before you say yes." : ""}\n\n${simulated}`,
    notice: shut.length ? { title: `${many(shut.length, "entry", "entries")} not filed: your role does not allow it`, body: `${list(shut.map(x => `“${short(said(x.row, columns), 60)}”`))}. As ${ROLES[role()].a} you can file for clients, partners and campaigns where you may change a task${secret ? ", and only executives file margins and discounts" : ""}. It stays in your log.` } : undefined,
    action: open.length ? { dept, file: open.map(({ row }) => ({ id: row.id, ...state(row, columns) === "filed" && { fix: true } })) } : undefined, follow: open.length ? [] : ["What can I do in my role?"] };
}

/* ---- the confirmations ---- */
const live = new Set(), again = () => { for (const c of live) if (c.el.isConnected) { c.placed = true; c.refresh(); } else if (c.placed) live.delete(c); }; onLog(again); onFiled(again);
const settled = ({ title, text, state }) => { const card = createActionConfirmation({ title }); card.settle(state, text); return card.el; };
const pause = () => new Promise(r => setTimeout(r, 700)); // as long as sending something would take
export function askToFile(action, keep) {
  const box = document.createElement("div"), every = document.createElement("button"), cards = []; box.className = "filing"; every.type = "button"; every.className = "kx-btn"; every.dataset.intent = "secondary"; every.hidden = true;
  const ready = () => cards.filter(c => c.ready && c.el.dataset.state === "waiting"), count = () => { const n = ready().length; every.hidden = n < 2; every.textContent = `File all ${n} that are clear`; };
  for (const item of action.file) { const card = item.end ? { el: settled(item.end) } : one(action.dept, item, keep, count); if (!item.end && card.refresh) { cards.push(card); live.add(card); } box.append(card.el); }
  every.addEventListener("click", () => { const l = ready(); box.tabIndex = -1; box.focus({ preventScroll: true }); for (const c of l) c.approve(); count(); }); box.append(every); count(); return box;
}
function one(dept, item, keep, count) {
  const { id, fix } = item, gone = text => ({ el: settled({ title: "This entry can’t be filed", state: "failed", text }) }), first = rowOf(dept, id); if (!first.row) return gone("It is no longer in your log.");
  if (!fix && state(first.row, first.columns) === "filed") return { el: settled({ title: "This entry is filed", state: "done", text: "It was sent already, and nothing in it has changed since." }) };
  const from = { ...understand(first.row, first.columns, dept, item.picks), dept }; if (refused(from)) return gone(`As ${ROLES[role()].a} you may not file it.`);
  const out = {}, picks = item.picks = { ...item.picks }; let now = null; // now: what the card shows, and what a yes is about
  function review(v, changed) {
    if (changed) { picks[changed] = v[changed]; if (changed === "stat") delete picks.value; keep(); }
    const { row, columns } = rowOf(dept, id); if (!row || isEmpty(row)) { now = null; out.ready = false; queueMicrotask(count); return { title: "This entry can’t be filed", missing: "It is no longer in your log." }; }
    const u = understand(row, columns, dept, picks), q = question(u), may = q || mayFile(u.record, u.stat), was = u.was, text = `“${short(said(row, columns), 140)}”`, copy = !was && twin(row), unchanged = was && !q && was.record === u.record && was.stat === u.stat && was.value === u.value;
    now = q || !may ? null : { row, columns, u, after: attempts(id).length }; out.ready = !!now && !copy && !unchanged; queueMicrotask(count);
    const same = unchanged && fix && state(row, columns) === "filed", e = now && effect(id, u.record, u.stat, u.value);
    return { title: was ? "Send a correction?" : "File this entry?", confirmLabel: was ? "Send correction" : "File entry",
      body: [text, u.one ? "No number is given, so I count it as one." : "", copy ? "You already filed an entry that says exactly this. File it only if it happened twice." : ""].filter(Boolean).join(" "),
      missing: q ? q[1] : !may ? `As ${ROLES[role()].a} you may not file this. Choose something else, or cancel.` : same ? "This is what was filed. Change what is wrong with it." : "", wrong: q ? q[0] : !may ? ["record"] : [],
      values: { stat: u.stat?.id || "", record: u.record?.id || "", value: "value" in picks ? picks.value : u.stat ? typed(u) : "" },
      changes: e ? [{ label: "Record", to: `${u.record.object} ${u.record.no}, ${u.record.name}` }, { label: "Field", to: u.stat.name }, { label: "Value", from: e.from === e.to ? "" : show(e.from, u.stat), to: e.from === e.to ? `${show(e.to, u.stat)}, as it is now` : show(e.to, u.stat) }, ...e.back ? [{ label: "Taken back", to: `${e.back.stat.name}, ${e.back.record.name}: ${show(e.back.from, e.back.stat)} → ${show(e.back.to, e.back.stat)}` }] : []] : [] };
  }
  const card = createActionConfirmation({ review, fields: [
    { name: "stat", label: "Statistic", placeholder: "Choose a statistic", options: [...new Set([dept, ...myDepts(), ...DEPTS])].flatMap(d => STATS.filter(s => s.dept === d && RECORDS.some(r => r.kind === s.kind && mayFile(r, s)))).map(s => ({ value: s.id, label: s.name, group: s.dept })) },
    { name: "record", label: "For", placeholder: "Choose who it is for", options: Object.entries({ deal: "Clients", partner: "Partners", campaign: "Campaigns" }).flatMap(([k, group]) => RECORDS.filter(r => r.kind === k && mayFile(r)).map(r => ({ value: r.id, label: r.name, group }))) },
    { name: "value", label: "How much" }] });
  card.decision.then(async yes => {
    const end = (state, title, text) => { item.end = { state, title, text }; delete item.picks; card.settle(state, text); keep(); live.delete(out); count(); }; if (!yes) { item.end = { state: "cancelled", title: "Not filed", text: "Cancelled. The entry stays in your log." }; keep(); live.delete(out); count(); return; }
    const shown = now, cells = JSON.stringify(shown.row.cells); await pause(); if (!card.el.isConnected) return; // the conversation was closed: no yes of an old card runs on
    const { row, columns } = rowOf(dept, id), { u } = shown; if (!row || JSON.stringify(row.cells) !== cells) { end("failed", "Not filed", "The entry was changed after you said yes to it. Nothing was sent. Ask me again."); return; }
    const r = file({ entry: id, after: shown.after, dept, record: u.record, stat: u.stat, value: u.value, cells: row.cells, said: said(row, columns) }); ask(dept, [id], false);
    const what = `${u.stat.name}, ${u.record.name}`; if (r.no) end("failed", what, r.no); else if (r.state === "failed") end("failed", what, `Failed: ${r.why} Nothing was filed. Ask me to file it again.`); else end("done", what, `${u.was ? "Corrected" : "Filed"}. It is now ${show(r.to, u.stat)}.`);
  });
  return Object.defineProperties(out, { el: { value: card.el }, refresh: { value: card.refresh }, approve: { value: card.approve } });
}
/* Whether something kept with a conversation is an offer of ours. */
const str = (s, most = 300) => typeof s === "string" && s.length <= most;
export const isFiling = a => !!a && DEPTS.includes(a.dept) && Array.isArray(a.file) && a.file.length > 0 && a.file.length <= MOST && a.file.every(f => f && /^[\w-]{1,40}$/.test(f.id) && (f.fix === undefined || f.fix === true) && (f.picks === undefined || !!f.picks && Object.entries(f.picks).every(([k, v]) => ["stat", "record", "value"].includes(k) && str(v))) && (f.end === undefined || !!f.end && ["done", "failed", "cancelled"].includes(f.end.state) && str(f.end.title) && str(f.end.text)));
