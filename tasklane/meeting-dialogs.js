/* One meeting (what, when, who, and Join), and the form to book or change one. Kinetic Dialogs, so the window-layers rule holds by itself: they minimize what floats, such as the assistant.
   Everyone sees a meeting; who may change it is in meetings.js. */
import { ME, TODAY, PROJECTS, people, team, esc, day, iso, fmt } from "./data.js";
import { $, openDialog } from "./shell.js";
import { name, pic } from "./people.js";
import { badges, slug } from "./depts.js";
import { onRole } from "./roles.js";
import { clean } from "./kept.js";
import { LANGUAGES, LENGTHS, TITLE, NOW, clock, minuteOf, timesOf, dayName, lengthName, lastDay, meeting, everyone, isOver, isPast, busy, locked, roomOf, put, cancel, newId, onMeetings } from "./meetings.js";

const SPARKLES = `<svg class="i" data-lucide="sparkles" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/></svg>`;
export const assistantMark = text => `<span class="helper">${SPARKLES}${text}</span>`;
const field = (id, label, html) => `<div class="kx-field"><label class="kx-field-label" for="${id}">${label}</label>${html}</div>`, error = (id, text = "") => `<span class="kx-field-error" id="${id}" hidden>${text}</span>`;
const options = (list, now) => list.map(([v, n]) => `<option value="${esc(String(v))}"${String(v) === String(now) ? " selected" : ""}>${esc(n)}</option>`).join("");
document.body.insertAdjacentHTML("beforeend", `<dialog id="meeting" class="kx-dialog" aria-labelledby="meeting-t"><div class="kx-dialog-panel"></div></dialog>
  <dialog id="book" class="kx-dialog" data-size="lg" aria-labelledby="book-t" data-close-on-overlay="false"><form method="dialog" class="kx-dialog-panel" novalidate>
    <h2 id="book-t" class="kx-dialog-title"></h2>
    <div class="kx-fieldset">
      ${field("b-title", "Title", `<input class="kx-input" id="b-title" name="title" maxlength="${TITLE}" required autocomplete="off" placeholder="e.g. Go through the clinics’ questions" aria-describedby="b-err" />${error("b-err", "Give the meeting a title.")}`)}
      <div><div class="row when">${field("b-date", "Date", `<input class="kx-input" id="b-date" name="date" type="date" min="${iso(TODAY)}" max="${lastDay}" required aria-describedby="b-err2" />`)}${field("b-start", "Starts at", `<input class="kx-input" id="b-start" name="start" type="time" step="300" required aria-describedby="b-err2" />`)}${field("b-length", "Length", `<select class="kx-select" id="b-length" name="minutes"></select>`)}</div>${error("b-err2")}</div>
      <fieldset class="invite" aria-describedby="b-err3 b-busy"><legend class="kx-field-label">Attendees</legend><div class="invite-list"></div>${error("b-err3", "Choose at least one person.")}<p class="kx-field-hint" id="b-busy" role="status"></p></fieldset>
      <div class="row">${field("b-language", "Transcript language", `<select class="kx-select" id="b-language" name="language">${options(LANGUAGES)}</select>`)}${field("b-project", "Project (optional)", `<select class="kx-select" id="b-project" name="project">${options([["", "None"], ...PROJECTS.map(p => [p.name, p.name])])}</select>`)}</div>
      <div class="switches"><label class="kx-switch"><span class="kx-switch-label">Invite the assistant<span class="kx-field-hint">It follows the talk and answers questions about it. In this demo that is a script, with no AI and no microphone.</span></span><input type="checkbox" role="switch" class="kx-switch-input" name="assistant" /><span class="kx-switch-track" aria-hidden="true"><span class="kx-switch-thumb"></span></span></label></div>
    </div>
    <footer class="kx-dialog-footer"><button class="kx-btn" data-intent="ghost" type="button" data-cancel>Close</button><button class="kx-btn" data-intent="primary" type="submit"></button></footer>
  </form></dialog>`);

/* ---- one meeting ---- */
const one = $("#meeting"), panel = one.firstElementChild; let shown = null; // { id, back, done }
const fact = (label, html) => `<div><dt>${label}</dt><dd>${html}</dd></div>`, whole = date => fmt(day(date), { weekday: "long", month: "long", day: "numeric" });
function draw() {
  const m = shown && meeting(shown.id); if (!m) { one.close(); return; } const no = locked(m), over = isOver(m), near = dayName(m.date), had = panel.contains(document.activeElement) && document.activeElement.dataset.f;
  const who = id => `<li>${pic(id)}<div>${name(id, `<b>${esc(people[id][0])}</b>`)}${id === m.hostId ? " <small>Host</small>" : ""}${badges(id)}</div></li>`;
  panel.innerHTML = `<h2 id="meeting-t" class="kx-dialog-title" tabindex="-1">${esc(m.title)}</h2>
    <dl class="facts">${fact("When", `<span>${near === "Today" || near === "Tomorrow" ? `${near}, ` : ""}${whole(m.date)}<br>${timesOf(m)}, ${lengthName(m.minutes)}</span>`)}${fact("Transcript language", LANGUAGES.find(([k]) => k === m.language)[1])}
      ${fact("Assistant", m.assistant ? assistantMark("Invited") : "Not invited")}${fact("Project", m.project ? `<a href="projects.html#${slug(m.project)}">${esc(m.project)}</a>` : "None")}</dl>
    <section class="attending" aria-labelledby="meeting-who"><h3 id="meeting-who">People</h3><ul>${everyone(m).map(who).join("")}</ul></section>${no ? `<p class="kx-field-hint">${no}</p>` : ""}
    <footer class="kx-dialog-footer"><button class="kx-btn" data-intent="ghost" type="button" data-f="close">Close</button>${no ? "" : `<button class="kx-btn" data-intent="secondary" type="button" data-f="cancel">Cancel meeting</button><button class="kx-btn" data-intent="secondary" type="button" data-f="edit">Edit</button>`}${over ? "" : `<a class="kx-btn" data-intent="primary" data-f="join" href="${roomOf(m)}">Join</a>`}</footer>`;
  if (had) (panel.querySelector(`[data-f="${had}"]`) || panel.querySelector("h2")).focus();
}
export function showMeeting(m, back, done) { shown = { id: m.id, back, done }; draw(); openDialog(one, () => shown?.back(), panel.querySelector('[data-f="join"]') || panel.querySelector("h2")); }
one.addEventListener("click", e => {
  const f = e.target.closest("[data-f]")?.dataset.f; if (!f || f === "join") return; const { id, back, done } = shown, m = meeting(id); if (f === "close" || !m || locked(m)) { one.close(); return; }
  shown = null; one.close(); if (f === "edit") book(m, m, back, done); else { const what = cancel(id); if (what) done(m, what, `Cancelled “${m.title}”`); }
});
const again = () => { if (one.open) draw(); }; onMeetings(again); onRole(again); // cancelled in another tab, or another role

/* ---- booking and changing ---- */
const dialog = $("#book"), form = dialog.querySelector("form"), people_ = form.querySelector(".invite-list"); let booking = null; // { m, done }
const wrong = (id, on, inputs, text) => { const n = $(`#${id}`); if (text) n.textContent = text; n.hidden = !on; for (const i of inputs) if (on) i.setAttribute("aria-invalid", "true"); else i.removeAttribute("aria-invalid"); return on; };
const picked = () => [...people_.querySelectorAll("input:checked")].map(i => i.value), minutes = () => +form.minutes.value;
/* m: the one to change, or null for a new one. when: { date, start } to begin with; no start is the next good time. done(m, what, text): it is kept. */
export function book(m, when, back, done) {
  form.reset(); booking = { id: m?.id, done }; const host = m?.hostId || ME, now = when.date === iso(TODAY), start = when.start || (now ? "10:30" : "10:00");
  $("#book-t").textContent = m ? "Change this meeting" : "Book a meeting"; form.querySelector("[type=submit]").textContent = m ? "Save" : "Book meeting";
  form.title.value = m?.title || ""; form.date.value = when.date; form.start.value = start; form.minutes.innerHTML = options([...new Set([...LENGTHS, ...m ? [m.minutes] : []])].sort((a, b) => a - b).map(n => [n, lengthName(n)]), m?.minutes || 30);
  people_.innerHTML = Object.keys(team).filter(id => id !== host).map(id => `<label class="kx-check"><input type="checkbox" class="kx-check-input" name="who" value="${id}"${m?.attendeeIds.includes(id) ? " checked" : ""}><span class="kx-check-box" aria-hidden="true"></span>${pic(id)}<span class="member"><span>${esc(people[id][0])}${id === ME ? " (you)" : ""}</span> ${badges(id)}</span></label>`).join("");
  form.language.value = m?.language || "en"; form.project.value = m?.project || ""; form.assistant.checked = m ? m.assistant : true;
  wrong("b-err", false, [form.title]); wrong("b-err2", false, [form.date, form.start]); wrong("b-err3", false, []); meanwhile(); openDialog(dialog, back, form.title);
}
/* It can be booked all the same: they may be able to move the other one. */
function meanwhile() {
  const ids = form.date.value && form.start.value ? busy([...booking.id ? [meeting(booking.id)?.hostId || ME] : [ME], ...picked()], form.date.value, form.start.value, minutes(), booking.id) : [], text = ids.length ? `${ids.map(id => id === ME ? "You" : people[id][0]).join(", ")} ${ids.length === 1 && ids[0] !== ME ? "has" : "have"} another meeting then.` : "";
  if ($("#b-busy").textContent !== text) $("#b-busy").textContent = text;
}
function whenWrong() {
  const { date, start } = form, d = date.value && day(date.value); if (!d || d < TODAY || d > day(lastDay)) return ["Choose a day from today to Dec 31.", date];
  if (!start.value) return ["Choose when it starts.", start]; if (isPast(date.value, minuteOf(start.value))) return [`It is ${clock(minuteOf(NOW))} in this demo. Choose a later time.`, start];
  return minuteOf(start.value) + minutes() > 1440 ? ["It has to end on the same day.", start] : null;
}
form.addEventListener("input", e => {
  if (e.target === form.title) wrong("b-err", false, [form.title]); else if (e.target.name === "who") wrong("b-err3", false, []); if ([form.date, form.start, form.minutes].includes(e.target)) wrong("b-err2", false, [form.date, form.start]); meanwhile();
});
form.querySelector("[data-cancel]").addEventListener("click", () => dialog.close());
form.addEventListener("submit", e => {
  const { id, done } = booking, was = id && meeting(id), title = clean(form.title.value, TITLE), when = whenWrong(), who = picked();
  const bad = [wrong("b-err", !title, [form.title]) && form.title, wrong("b-err2", !!when, when ? [when[1]] : [], when?.[0]) && when[1], wrong("b-err3", !who.length, []) && people_.querySelector("input")].find(Boolean); if (bad) { e.preventDefault(); bad.focus(); return; }
  if (id && (!was || locked(was))) return; // cancelled in another tab, or another role by now
  const m = { id: id || newId(), title, date: form.date.value, start: form.start.value, minutes: minutes(), hostId: was?.hostId || ME, attendeeIds: who, assistant: form.assistant.checked, language: form.language.value, ...form.project.value && { project: form.project.value } };
  if (was && JSON.stringify(was) === JSON.stringify(m)) return; const what = put(m); if (what) done(meeting(m.id), what, `${was ? "Changed" : "Booked"} “${title}”`);
});
