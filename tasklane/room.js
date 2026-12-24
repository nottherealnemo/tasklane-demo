/* The meeting room (meeting.html): which meeting it is, what is said there, and what is kept of it.
   Meetings are booked on meetings.html and kept by meetings.js; the room only reads them there.
   What happens in the room is kept as tasklane.room.<meeting>: { v, at, language, assistant, booked, saved, notes }.
     booked { language, assistant } of the meeting when you chose yours here: once the meeting is changed there, the change counts
     at     how many lines of the script (room-script.js) were said     saved   when you last left, or 0
     notes  { id, kind, text, who, due, task }, kind "summary", "decision" or "action". who, due: whose action it is and until when. task: the key of the task made of it, or "" */
import { ME, TODAY, LAST, team, day } from "./data.js";
import { SAMPLE, meeting } from "./meetings.js";
import { put, drop, clean, isTime } from "./kept.js";
import { HANDOVER, CATCH_UP } from "./room-script.js";

export const LANGUAGES = [["en", "Original", ""], ["vi", "Tiếng Việt", "Vietnamese"], ["ja", "日本語", "Japanese"], ["es", "Español", "Spanish"], ["fr", "Français", "French"]]; // key, its own name, in English
export const KINDS = [["summary", "Summary", "Add to summary"], ["decision", "Decisions", "Add decision"], ["action", "Action items", "Add action item"]], MOST = 200;

const isWho = id => typeof id === "string" && Object.hasOwn(team, id), isLanguage = l => LANGUAGES.some(x => x[0] === l);
/* The meeting with this id, or the sample. missing: it was asked for and is not there. */
export function findMeeting(id) { const found = id && meeting(id); return { project: "", ...found || meeting(SAMPLE), missing: !!id && !found }; }
/* Whose camera is on. A part of the script too: what is shown of them is a drawing. */
const NO_CAMERA = ["NR", "QP"]; export const cameraOn = id => !NO_CAMERA.includes(id);
/* Who is there, the host first, and what they say: { who, text: { en, vi, … }, time, notes }. time: where in the talk it comes. */
export function scriptOf(m) {
  const sample = m.id === SAMPLE, seats = [...new Set([m.hostId, ...m.attendeeIds])], ids = [...new Set([...seats, ...sample ? HANDOVER.map(l => l.who) : [], ME])], who = w => typeof w === "number" ? seats[w % seats.length] : w; let clock = 0;
  const lines = (sample ? HANDOVER : CATCH_UP).map(({ who: w, notes, ...text }) => {
    const time = `${Math.floor(clock / 60)}:${String(Math.floor(clock % 60)).padStart(2, "0")}`; clock += text.en.split(" ").length * .4 + 1.5;
    return { who: who(w), text, time, notes: notes.map(([kind, t, by, due]) => ({ kind, text: t, who: by === undefined ? "" : who(by), due: due === undefined ? 0 : typeof due === "number" ? TODAY + due : day(due) })) };
  });
  return { ids, lines };
}

const isNote = n => typeof n?.id === "string" && /^[\w-]{1,40}$/.test(n.id) && KINDS.some(k => k[0] === n.kind) && typeof n.text === "string";
export const blank = m => ({ at: 0, language: m.language, assistant: m.assistant, booked: { language: m.language, assistant: m.assistant }, saved: 0, notes: [] });
export function load(m, most) { // most: how many lines there are
  let r; try { r = JSON.parse(localStorage.getItem(`tasklane.room.${m.id}`)); } catch {} if (r?.v !== 1) return blank(m);
  const ids = new Set();
  return { at: Number.isInteger(r.at) && r.at >= 0 && r.at <= most ? r.at : 0, language: isLanguage(r.language) && r.booked?.language === m.language ? r.language : m.language, assistant: typeof r.assistant === "boolean" && r.booked?.assistant === m.assistant ? r.assistant : m.assistant, booked: blank(m).booked, saved: isTime(r.saved) ? r.saved : 0,
    notes: Array.isArray(r.notes) ? r.notes.filter(n => isNote(n) && !ids.has(n.id) && ids.add(n.id)).map(n => ({ id: n.id, kind: n.kind, text: clean(n.text, MOST), who: n.kind === "action" ? isWho(n.who) ? n.who : ME : "", due: n.kind === "action" ? Number.isInteger(n.due) && n.due >= TODAY && n.due <= LAST ? n.due : TODAY + 7 : 0, task: typeof n.task === "string" && /^[A-Z]{3}-\d{1,6}$/.test(n.task) ? n.task : "" })) : [] };
}
export const save = (m, room) => put(`room.${m.id}`, room), forget = m => drop(`room.${m.id}`);
