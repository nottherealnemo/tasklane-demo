/* Meetings: who meets when. The Meetings page (meetings.html) books, changes and cancels them; the meeting room (meeting.html?id=<id>) is where they take place.
   Kept in this browser, all in one record that both pages read:
     tasklane-meetings-v1   [{ id, title, date "YYYY-MM-DD", start "HH:MM", minutes, hostId, attendeeIds, assistant, language, project }]
   attendeeIds: everyone invited but the host. assistant: whether the platform's assistant is invited. project: the name of one, or not there.
   Nobody is told anything, and there is no real calendar behind it. Every sample is invented. inbox.js brings this file to each page, so Undo works on the next one too. */
import { ME, TODAY, LAST, team, PROJECTS, day, iso, fmt, extra } from "./data.js";
import { clean } from "./kept.js";
import { role, myDepts } from "./roles.js";

export const KEY = "tasklane-meetings-v1", SAMPLE = "demo-sync", TITLE = 80;
export const LANGUAGES = [["en", "English"], ["vi", "Vietnamese"], ["ja", "Japanese"], ["es", "Spanish"], ["fr", "French"]], LENGTHS = [15, 30, 45, 60, 90, 120];
/* It is always 9:40 on the demo's day, so the sample that is about to start always is. */
export const NOW = "09:40";
const at = time => { const [h, m] = time.split(":"); return h * 60 + +m; };
const meet = (id, title, date, start, minutes, hostId, attendeeIds, assistant, language, project) => ({ id, title, date: `2026-${date}`, start, minutes, hostId, attendeeIds, assistant, language, ...project && { project } });
const sample = meet(SAMPLE, "Harlow Retail CRM handover", "10-15", "10:00", 30, "DV", ["MN", "TA", "NR", "LH"], true, "en", "Harlow Retail CRM");
const samples = [
  meet("s-licenses", "Harlow license numbers", "10-13", "14:00", 45, "MN", ["DV", "SB"], true, "en", "Harlow Retail CRM"),
  meet("s-standup", "Delivery stand-up", "10-14", "09:00", 15, "TA", ["NR"], false, "en"),
  sample,
  meet("s-pilot", "Support Assistant pilot check", "10-15", "14:00", 45, "LH", ["MN", "NR"], true, "en", "Support Assistant"),
  meet("s-budget", "Campaign budget", "10-15", "14:30", 30, "HL", ["SB"], false, "en", "Autumn campaign"),
  meet("s-webinar", "Webinar run-through", "10-16", "11:00", 60, "HL", ["DV", "MN"], true, "en", "Autumn campaign"),
  meet("s-clinics", "Brightwater clinics call", "10-16", "15:30", 30, "TA", ["LH"], true, "vi", "Brightwater Clinics"),
  meet("s-renewals", "Partner renewals review", "10-19", "10:30", 45, "QP", ["SB", "MN"], false, "en", "Partner renewals"),
  meet("s-osaka", "First call with the Osaka office", "10-21", "09:00", 30, "MN", ["DV"], true, "ja"),
  meet("s-fields", "Match the customer fields", "10-22", "13:00", 60, "NR", ["MN", "SB"], true, "en", "Orchard Foods ERP"),
  meet("s-planning", "Pre-sales planning for November", "10-29", "10:00", 60, "MN", ["NR"], false, "en")
];

/* Whatever is stored is looked at first, and left out if it is not as it should be. The sample is always there, as it is above. */
const isWho = v => typeof v === "string" && Object.hasOwn(team, v), isDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isInteger(day(s)) && iso(day(s)) === s;
function right(m) {
  const title = typeof m?.title === "string" ? clean(m.title, TITLE) : ""; if (!title || typeof m.id !== "string" || !/^[\w-]{1,60}$/.test(m.id) || !isDay(m.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(m.start) || !Number.isInteger(m.minutes) || m.minutes < 5 || at(m.start) + m.minutes > 1440 || !isWho(m.hostId) || !Array.isArray(m.attendeeIds)) return null;
  return { id: m.id, title, date: m.date, start: m.start, minutes: m.minutes, hostId: m.hostId, attendeeIds: [...new Set(m.attendeeIds)].filter(id => isWho(id) && id !== m.hostId), assistant: m.assistant === true, language: LANGUAGES.some(([k]) => k === m.language) ? m.language : "en", ...PROJECTS.some(p => p.name === m.project) && { project: m.project } };
}
const order = (a, b) => (a.date + a.start).localeCompare(b.date + b.start) || a.minutes - b.minutes;
let all = [], loose = null; // loose: what the browser could not store; the tab keeps it
function read() {
  let found = loose; if (!found) try { found = JSON.parse(localStorage.getItem(KEY)); } catch {}
  const seen = new Set([SAMPLE]); all = [sample, ...(Array.isArray(found) ? found : samples).map(right).filter(m => m && !seen.has(m.id) && seen.add(m.id))].sort(order); return all;
}
function store(list) { const text = JSON.stringify(list.sort(order)); loose = null; try { localStorage.setItem(KEY, text); if (localStorage.getItem(KEY) !== text) loose = list; } catch { loose = list; } read(); for (const f of ears) f(); }
const ears = []; export const onMeetings = f => ears.push(f); // f(): one was booked, changed or cancelled, here or in another tab
addEventListener("storage", e => { if (e.storageArea === localStorage && (e.key === null || e.key === KEY)) { loose = null; read(); for (const f of ears) f(); } });
if (localStorage.getItem(KEY) !== JSON.stringify(read())) store(all); // so the room finds them, whichever page came first

export const meetings = () => all, meeting = id => all.find(m => m.id === id), roomOf = m => `meeting.html?id=${encodeURIComponent(m.id)}`;
export const everyone = m => [m.hostId, ...m.attendeeIds], isMine = m => everyone(m).includes(ME);
export const endOf = m => at(m.start) + m.minutes, isPast = (date, minute) => day(date) < TODAY || day(date) === TODAY && minute <= at(NOW), isOver = m => isPast(m.date, endOf(m));
export const upcoming = () => all.filter(m => !isOver(m)), minuteOf = at;
export const clock = n => new Date(n * 6e4).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }), timesOf = m => `${clock(at(m.start))} – ${clock(endOf(m))}`;
export const dayName = (date, long) => { const n = day(date); return n === TODAY ? "Today" : n === TODAY + 1 ? "Tomorrow" : fmt(n, long ? { weekday: "long", month: "long", day: "numeric" } : { weekday: "short", month: "short", day: "numeric" }); };
export const lengthName = n => n < 60 ? `${n} minutes` : n % 60 ? `${Math.floor(n / 60)} h ${n % 60} min` : n === 60 ? "1 hour" : `${n / 60} hours`;
/* Whoever of these has something else then. but: the meeting it is about. */
export const busy = (ids, date, start, minutes, but) => ids.filter(id => all.some(m => m.id !== but && m.date === date && everyone(m).includes(id) && at(m.start) < at(start) + minutes && at(start) < endOf(m)));

/* Why someone may not change or cancel it, or "" if they may. A member: what they host. A lead: also what someone of their department hosts. An executive: all. */
export function locked(m, r = role()) {
  if (m.id === SAMPLE) return "This sample always stays as it is, so there is a meeting to join."; if (isOver(m)) return "This meeting is over.";
  return r === "exec" || m.hostId === ME || r === "lead" && team[m.hostId].depts.some(d => myDepts().includes(d)) ? "" : r === "lead" ? "Only the host, a lead of their department or an executive can change it." : "Only the host can change it, or a department lead or an executive.";
}

/* Each change is made to what is stored now, as another tab may have changed the rest. It answers a note of what to take back, for revert() in data.js; put(m) is null if it cannot be. */
const undo = (id, before) => ({ sync: { kind: "meeting", id, before } });
export function put(m) { m = right(m); if (!m || m.id === SAMPLE) return null; const before = read().find(o => o.id === m.id) || null; store([...all.filter(o => o.id !== m.id), m]); return undo(m.id, before); }
export function cancel(id) { const before = read().find(m => m.id === id); if (!before || id === SAMPLE) return null; store(all.filter(m => m.id !== id)); return undo(id, before); }
export const newId = () => `m-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, lastDay = iso(LAST);
extra.revert.meeting = ({ id, before }) => { if (before) put(before); else cancel(id); };
