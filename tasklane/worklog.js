/* The Work log of the signed-in person: one table for each department, with its own starting template, which they change as they like (columns, rows, order). Kept in this browser:
     tasklane.worklog.<person>.<department>   { v, columns: [{ id, name, type, size }], rows: [{ id, cells: { column: text }, asked }] }
     tasklane.worklog.<person>                { v, dept, of }   the table they last had open, and the departments they were in then
   Until something is changed there is no record and the template shows. asked: what the entry said when the assistant had to ask about it.
   The templates and their examples are INVENTED: nobody asked the departments how they work. */
import { ME, DEPTS } from "./data.js";
import { put, drop, clean } from "./kept.js";
import { myDepts } from "./roles.js";
import { filedOf, lastTry } from "./salesforce.js";

const slug = s => s.toLowerCase().replace(/ /g, "-");
const date = { id: "date", name: "Date", type: "date", size: "sm" }, col = (id, name, type = "text", size = type === "text" ? "md" : "sm") => ({ id, name, type, size });
/* columns, then the examples: the day in October, then a text for each other column. */
const TEMPLATE = {
  Sales: [[date, col("who", "Client"), col("what", "What happened", "text", "lg"), col("number", "Amount", "number")], [
    [14, "Harlow Retail", "Meeting with their finance lead about the license numbers"], [14, "Brightwater", "New deal value after they added two clinics", "$48,500"], [15, "Kestrel Insurance", "Call: they decide about the pilot on Friday"],
    [15, "", "Met someone from a hotel group at the trade fair"], [15, "Orchard Foods", "Meeting about the import, they want a date"]]],
  "Pre-sales solutions": [[date, col("who", "Client"), col("what", "What I did", "text", "lg"), col("number", "Number", "number")], [
    [14, "Harlow Retail", "Demo of the service desk for Priya’s team"], [14, "Brightwater", "Workshop about the support plan", "3 hours"], [15, "Tidewater Travel", "Went through their list. Open technical questions left:", "4"],
    [15, "", "Demo of the assistant for a travel company"], [15, "Harlow Retail", "Prepared things for next week"], [15, "Kestrel Insurance", "Demo of the pilot, with their own questions"]]],
  "Partner management": [[date, col("who", "Partner"), col("what", "What changed", "text", "lg"), col("number", "Number", "number")], [
    [13, "Google Cloud", "New certifications in the team", "2"], [14, "AWS", "Deals registered this week", "1"], [15, "Salesforce", "Extra discount agreed for the year", "18%"], [15, "Oracle", "Exam booked, the result comes next week"]]],
  Delivery: [[date, col("who", "Client"), col("what", "Work done", "text", "lg"), col("number", "Hours", "number")], [
    [14, "Brightwater", "Moved the pilot group to the new mail", "6"], [14, "Harlow Retail", "Milestone: the data model is signed off"], [15, "Orchard Foods", "Matched the customer fields", "5"], [15, "", "Fixed sign-in on the shared computers", "2"]]],
  "Customer success": [[date, col("who", "Client"), col("what", "What I heard", "text", "lg"), col("number", "Number", "number")], [
    [13, "Brightwater", "Satisfaction score after the first month", "8"], [14, "Tidewater Travel", "Active users this week", "34"], [15, "Harlow Retail", "Open support cases", "3"], [15, "Kestrel Insurance", "They like it, with a few small complaints"]]],
  Marketing: [[date, col("who", "Campaign"), col("what", "What happened", "text", "lg"), col("number", "Number", "number")], [
    [13, "Support Assistant webinar", "New registrations after the second mail", "42"], [14, "Year-end offer", "Leads from the landing page", "17"], [15, "Support Assistant webinar", "Ads for the last week", "$1,200"], [15, "", "Leads from the trade fair", "11"]]],
  Finance: [[date, col("who", "Client"), col("what", "What I did", "text", "lg"), col("number", "Amount", "number")], [
    [13, "Harlow Retail", "Invoice for the discovery workshops", "$9,600"], [14, "Brightwater", "Payment received", "$4,200"], [15, "Harlow Retail", "Checked the margin after the discount", "29%"], [15, "", "Invoice corrected", "$310"]]]
};
export function template(dept) {
  const [columns, rows] = TEMPLATE[dept];
  return { columns: structuredClone(columns), rows: rows.map(([d, ...texts], i) => ({ id: `${slug(dept)}-${i + 1}`, cells: Object.fromEntries(columns.map((c, x) => [c.id, x ? texts[x - 1] : `2026-10-${d}`]).filter(([, v]) => v)) })) };
}

/* Whatever is stored is looked at first, and left out if it is not as it should be. A text loses only the marks that are not seen but turn others around. */
const ID = /^[\w-]{1,40}$/, plain = s => s.replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/[^\P{Cc}\n\t]/gu, "").slice(0, 2000);
function right(r) {
  if (r?.v !== 1 || !Array.isArray(r.columns) || !Array.isArray(r.rows)) return null; const seen = new Set(), once = id => typeof id === "string" && ID.test(id) && !(id in {}) && !seen.has(id) && !!seen.add(id);
  const columns = r.columns.slice(0, 12).filter(c => typeof c?.name === "string" && clean(c.name, 60) && once(c.id)).map(c => ({ id: c.id, name: clean(c.name, 60), type: ["text", "number", "date"].includes(c.type) ? c.type : "text", size: ["sm", "md", "lg"].includes(c.size) ? c.size : undefined })); if (!columns.length) return null;
  seen.clear(); return { columns, rows: r.rows.slice(0, 200).filter(x => x?.cells && typeof x.cells === "object" && once(x.id)).map(x => ({ id: x.id, cells: Object.fromEntries(columns.filter(c => typeof x.cells[c.id] === "string" && Object.hasOwn(x.cells, c.id) && x.cells[c.id]).map(c => [c.id, plain(x.cells[c.id])])), ...typeof x.asked === "string" && { asked: x.asked } })) };
}
const loose = new Map(), ears = [], nameOf = dept => `worklog.${ME}.${slug(dept)}`; // loose: what the browser could not store; the tab keeps it
export const onLog = f => ears.push(f); // f(dept): a table changed, here or in another tab
export function sheet(dept) {
  if (loose.has(dept)) return structuredClone(loose.get(dept)); let r; try { r = JSON.parse(localStorage.getItem(`tasklane.${nameOf(dept)}`)); } catch {} return right(r) || template(dept);
}
export function save(dept, { columns, rows }) { // false: only this tab has it
  const had = new Map(sheet(dept).rows.map(r => [r.id, r.asked])), next = { columns, rows: rows.map(({ id, cells, asked = had.get(id) }) => ({ id, cells, ...asked && { asked } })) }, ok = put(nameOf(dept), next);
  if (ok) loose.delete(dept); else loose.set(dept, next); for (const f of ears) f(dept); return ok;
}
export function reset(dept) { drop(nameOf(dept)); loose.delete(dept); for (const f of ears) f(dept); }
export const isChanged = dept => loose.has(dept) || localStorage.getItem(`tasklane.${nameOf(dept)}`) !== null;
addEventListener("storage", e => { if (e.storageArea === localStorage) for (const d of DEPTS) if (e.key === null || e.key === `tasklane.${nameOf(d)}`) for (const f of ears) f(d); });

/* The table that is open: the one last chosen, or that of the main department. Another department's template counts only until they change their own departments. */
const mine = () => [...myDepts()].sort().join("|"); let now = "", of = ""; try { const d = JSON.parse(localStorage.getItem(`tasklane.worklog.${ME}`)); if (DEPTS.includes(d?.dept)) { now = d.dept; of = d.of; } } catch {}
export const current = () => now && (myDepts().includes(now) || of === mine()) ? now : myDepts()[0];
export function choose(dept) { now = dept; of = mine(); put(`worklog.${ME}`, { dept, of }); }
let ticked = []; export const picked = () => ticked, pick = ids => ticked = ids; // the ticked entries, for the assistant

export const said = (row, columns) => columns.filter(c => c.type !== "date").map(c => clean(row.cells[c.id] || "", 300)).filter(Boolean).join(" · ");
export const isEmpty = row => !Object.keys(row.cells).some(k => k !== "date" && row.cells[k].trim());
const mark = row => JSON.stringify(Object.entries(row.cells).sort(([a], [b]) => a < b ? -1 : 1));
/* Whether an entry still says what it said when it was sent. A column that was deleted since does not count. */
export const same = (row, h, columns) => columns.every(c => (row.cells[c.id] || "") === (h.cells[c.id] || ""));
export function ask(dept, ids, on) { // remembers for which entries the assistant had to ask
  const s = sheet(dept); let any = false; for (const r of s.rows) if (ids.includes(r.id)) { const next = on ? mark(r) : ""; if ((r.asked || "") !== next) { r.asked = next; any = true; } } if (any) save(dept, s);
}
/* "draft", "asks" (needs info), "filed", "failed" or "update" (changed since it was filed). */
export function state(row, columns) {
  const last = lastTry(row.id), done = filedOf(row.id); if (last?.state === "failed" && same(row, last, columns)) return "failed"; if (done && same(row, done, columns)) return "filed";
  return row.asked && row.asked === mark(row) ? "asks" : done ? "update" : "draft";
}
export const STATE = { draft: ["Draft", ""], asks: ["Needs info", "warning"], update: ["Draft update", ""], filed: ["Filed", "success"], failed: ["Failed", "danger"] };
export const isOpen = (row, columns) => !isEmpty(row) && state(row, columns) !== "filed";
