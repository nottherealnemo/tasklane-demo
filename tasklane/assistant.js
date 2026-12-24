/* The assistant on every page: a button in the top bar and a Kinetic Chat Panel, with "View as" for the role. account.js brings it to each page.
   What it says comes from answers.js, which reads only what roles.js lets the role see. Nothing is sent anywhere and there is no model.
   Each role has a conversation of its own, so switching never shows what another role was told. It is kept in this browser as
     tasklane.chat.<role>   { v, turns: [{ from, text, state, sources, uses, notice, action, outcome, follow, about }] }   see answers.js
   and is looked at before it is used. An old answer about something the role may no longer see is not shown again. An action is kept as data, never as
   words: what it would do is worked out anew, with the permission of that moment, when it is shown and once more when someone says yes. */
import { connectConversation } from "../components/conversation/conversation.js";
import { initChatPanels } from "../components/chat-panel/chat-panel.js";
import { createSourceList } from "../components/source-card/source-card.js";
import { createAccessNotice } from "../components/access-notice/access-notice.js";
import { createActionConfirmation } from "../components/action-confirmation/action-confirmation.js";
import { createPromptSuggestions } from "../components/prompt-suggestions/prompt-suggestions.js";
import { setPrompt } from "../components/prompt-composer/prompt-composer.js";
import { showToast } from "../components/toast/toast.js";
import { ME, FIRST, LAST, STATUS, PRIO, byKey, team, people, fmt, statusName, prioName, change, addComment, redraw, onMe } from "./data.js";
import { put, drop } from "./kept.js";
import { undoable } from "./undo.js";
import { ROLES, role, setRole, onRole, myDepts, can, level, levelOf, view } from "./roles.js";
import { answer, starters, askToFile, isFiling } from "./filing.js"; // answers.js, and what is about the Work log

for (const f of ["../components/chat-message/chat-message.css", "../components/conversation/conversation.css", "../components/prompt-composer/prompt-composer.css", "../components/prompt-suggestions/prompt-suggestions.css", "../components/source-card/source-card.css", "../components/action-confirmation/action-confirmation.css", "../components/access-notice/access-notice.css", "../components/input/input.css", "../components/select/select.css", "../components/chat-panel/chat-panel.css", "assistant.css"])
  if (![...document.styleSheets].some(s => s.href === new URL(f, import.meta.url).href)) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: new URL(f, import.meta.url).href })); // so a page needs no lines of its own for this

const SPARKLES = '<svg class="i" data-lucide="sparkles" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/></svg>';
const CLOSE = '<svg data-lucide="x" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>', SEND = '<svg data-lucide="arrow-up" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>';
document.querySelector(".top-end > .kx-popover-wrap")?.insertAdjacentHTML("beforebegin", `<button class="kx-btn assistant-open" data-intent="secondary" type="button" id="assistant-open" data-opens-chat="#assistant" aria-haspopup="dialog" aria-expanded="false" aria-controls="assistant" aria-label="Ask the assistant" title="Ask the assistant">${SPARKLES}<span aria-hidden="true">Ask</span></button>`);
document.body.insertAdjacentHTML("beforeend", `<dialog class="kx-chat-panel" id="assistant" aria-labelledby="assistant-title">
  <header class="kx-chat-panel-header"><h2 class="kx-chat-panel-title" id="assistant-title">Assistant</h2><button type="button" class="kx-btn assistant-new" data-intent="ghost" data-size="sm">New chat</button><button type="button" class="kx-btn" data-intent="ghost" data-size="sm" data-chat-close aria-label="Close assistant">${CLOSE}</button></header>
  <div class="assistant-role"><label for="view-as">View as</label><select class="kx-select" id="view-as" aria-describedby="view-as-note">${Object.entries(ROLES).map(([k, r]) => `<option value="${k}">${r.name}</option>`).join("")}</select>
    <details><summary>What this role can do</summary><dl></dl></details><p id="view-as-note">Demo roles, not security: the pages show everything.</p></div>
  <div class="kx-conversation"><div class="kx-conversation-log" role="log" aria-live="off" aria-label="Conversation with the assistant" tabindex="0"><div class="kx-conversation-empty"><p class="kx-conversation-title">What would you like to know?</p><p></p></div></div></div>
  <div class="kx-chat-panel-footer"><form class="kx-prompt-composer"><label class="kx-prompt-composer-label" for="assistant-prompt">Ask the assistant</label><textarea class="kx-prompt-composer-input" id="assistant-prompt" rows="1" maxlength="1000" placeholder="Ask about work, people or a task"></textarea>
    <div class="kx-prompt-composer-bar"><span class="kx-prompt-composer-hint">Scripted answers, no AI model</span><button type="submit" class="kx-btn" data-intent="primary" data-size="sm" aria-label="Send">${SEND}</button></div></form></div>
</dialog>`);
const panel = document.getElementById("assistant"), $ = s => panel.querySelector(s), pick = $("#view-as"), empty = $(".kx-conversation-empty"), input = $("textarea"), form = $("form"), phone = matchMedia("(max-width: 640px)"); // as in chat-panel.js
const place = location.pathname.split("/").pop(), page = () => place === "task.html" ? new URLSearchParams(location.search).get("task")?.toUpperCase() : place === "requests.html" ? location.hash.match(/^#(REQ-\d+)$/)?.[1] : ""; // the task or request that is open
const still = () => document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---- an action, from data to words and back ---- */
const VALUE = { status: statusName, prio: prioName, who: id => people[id][0], due: n => fmt(n, { month: "long", day: "numeric" }) }, NAMED = { status: "Status", prio: "Priority", who: "Assigned to", due: "Due" };
const FITS = { status: v => STATUS.some(s => s[1] === v), prio: v => PRIO.some(p => p[1] === v), who: v => Object.hasOwn(team, v), due: v => Number.isInteger(v) && v >= FIRST && v <= LAST };
/* What an action would do now, or { no: why it can't be done }. */
function plan(a) {
  const t = byKey(a.key); if (!t || !level(t)) return { no: "This task is gone, or not open to your role. Nothing was changed." };
  if (a.say) return !can("see", t) ? { no: `As ${ROLES[role()].a} you can’t comment on this task. Nothing was posted.` }
    : { title: `Post this update on ${t.key}?`, body: "Everyone on the task will see it as your comment.", changes: [{ label: "Task", to: t.title }], confirmLabel: "Post update", run() { addComment(t, a.say.map(l => ({ k: "p", of: [[{ t: l }]] }))); redraw(); return `Posted on ${t.key}.`; } };
  if (!can("change", t)) return { denied: t };
  const [k, v] = Object.entries(a.set)[0]; if (t[k] !== a.was) return { no: `${NAMED[k]} of ${t.key} was changed in the meantime. Nothing was changed now. Ask me again to do it.` };
  return { title: `Change ${t.key}?`, body: t.title, changes: [{ label: NAMED[k], from: VALUE[k](t[k]), to: VALUE[k](v) }], confirmLabel: { status: "Change status", prio: "Change priority", who: "Hand over", due: "Change date" }[k], run() {
    const what = change(t, { [k]: v }), text = `${t.key}: ${NAMED[k].toLowerCase()} is now ${VALUE[k](v)}`; redraw(); undoable(text, what, t, redraw); return `Done. ${text}.`; } };
}
const denied = t => createAccessNotice({ title: "Your role can’t change this task", body: `As ${ROLES[role()].a} you can change ${role() === "member" ? "tasks assigned to you" : `tasks of ${myDepts().join(" and ")}, and your own`}. ${t.who === ME ? "" : `${people[t.who][0]} has this one.`}`.trim() });

/* ---- the conversation ---- */
const turns = new WeakMap(); // message → what goes with its words
let guide = null; // what a page adds, see guideWith()
let shown = role(), restoring = false; // shown: whose conversation is on screen
const chat = connectConversation(panel, { async respond(prompt, reply, { signal }) {
  const all = chat.log.messages, before = all.slice(0, all.indexOf(reply)).map(m => turns.get(m)).findLast(x => x?.about), ask = { page: page(), place, last: before?.about }, found = guide?.answer(prompt, view(), ask) ?? answer(prompt, view(), ask);
  turns.set(reply, {}); reply.thinking(found.doing); await wait(400, signal);
  const words = found.text.match(/\S+\s*/g) || [];
  for (let i = 0; i < words.length; i += 3) { if (signal.aborted) return; if (still()) { reply.append(words.slice(i).join("")); break; } reply.append(words.slice(i, i + 3).join("")); await wait(24, signal); }
  if (signal.aborted) return; dress(reply, found);
} });
const wait = (ms, signal) => still() ? Promise.resolve() : new Promise(r => { const t = setTimeout(r, ms); signal.addEventListener("abort", () => { clearTimeout(t); r(); }, { once: true }); });

/* What comes under the words: a notice, the tasks it is based on, something to say yes to, questions to go on with. */
function dress(reply, found) {
  const { sources = [], uses = {}, notice, action, outcome, follow = [], about = "" } = found, turn = { sources, uses, notice, action, outcome, follow, about }; turns.set(reply, turn);
  if (notice) reply.attach(createAccessNotice(notice));
  const open = sources.filter(s => level(byKey(s.key))); if (open.length) reply.attach(createSourceList(open.map(({ key, note }) => { const t = view().tasks.find(t => t.key === key); return { title: t.title, meta: `${key} · ${note}`, href: `task.html?task=${key}` }; })));
  if (action) reply.attach(ask(turn));
  if (follow.length) reply.attach(createPromptSuggestions(follow, { label: "Go on with" }));
}
function ask(turn) {
  const { action, outcome } = turn;
  if (action.file) return askToFile(action, keep);
  if (outcome) { const card = createActionConfirmation(outcome); card.settle(outcome.state, outcome.text); return card.el; }
  const now = plan(action); if (now.denied) return denied(now.denied);
  if (now.no) { const card = createActionConfirmation({ title: "This can’t be done any more" }); card.settle("failed", now.no); return card.el; }
  const { title, body, changes } = now, card = createActionConfirmation(now), end = (state, text) => { turn.outcome = { state, text, title, body, changes }; card.settle(state, text); keep(); };
  card.decision.then(yes => {
    if (!yes) { turn.outcome = { state: "cancelled", text: "Cancelled. Nothing was changed.", title, body, changes }; keep(); return; }
    const then = plan(action); // the role, the task and its value can all be different by now
    if (then.denied) end("failed", "Your role may not change this task. Nothing was changed."); else if (then.no) end("failed", then.no); else end("done", then.run());
  });
  return card.el;
}

/* ---- keeping it ---- */
const MOST = 40, text = (s, most) => typeof s === "string" && s.length <= most, short = s => text(s, 300);
function keep() {
  if (restoring) return; const all = chat.log.messages.slice(-MOST).map(m => ({ from: m.el.dataset.from, text: m.text, state: m.state === "thinking" || m.state === "writing" ? "stopped" : m.state, ...turns.get(m) }));
  if (all.length) put(`chat.${shown}`, { turns: all }); else drop(`chat.${shown}`);
}
const isAction = a => isFiling(a) || a && typeof a.key === "string" && (Array.isArray(a.say) ? a.say.length > 0 && a.say.length < 9 && a.say.every(l => text(l, 9000) && l) : a.set && Object.keys(a.set).length === 1 && Object.entries(a.set).every(([k, v]) => Object.hasOwn(FITS, k) && FITS[k](v) && FITS[k](a.was)));
function kept() {
  let r; try { r = JSON.parse(localStorage.getItem(`tasklane.chat.${shown}`)); } catch {} if (r?.v !== 1 || !Array.isArray(r.turns)) return [];
  return r.turns.slice(-MOST).filter(t => t && ["user", "assistant"].includes(t.from) && text(t.text, 20000)).map(t => ({ from: t.from, text: t.text, state: t.state, about: short(t.about) ? t.about : "",
    sources: Array.isArray(t.sources) ? t.sources.filter(s => short(s?.key) && short(s.note)).slice(0, 5) : [], uses: t.uses && typeof t.uses === "object" ? t.uses : {}, notice: short(t.notice?.title) && text(t.notice.body, 600) ? { title: t.notice.title, body: t.notice.body } : undefined,
    action: isAction(t.action) ? t.action : undefined, outcome: t.outcome && ["done", "failed", "cancelled"].includes(t.outcome.state) && short(t.outcome.text) && short(t.outcome.title) && (!t.outcome.body || short(t.outcome.body)) && Array.isArray(t.outcome.changes) && t.outcome.changes.length < 3 && t.outcome.changes.every(c => short(c?.label) && short(c.to) && (!c.from || short(c.from))) ? t.outcome : undefined, follow: Array.isArray(t.follow) ? t.follow.filter(short).slice(0, 6) : [] }));
}
function draw(arriving) { // the conversation of this role, as it was left
  restoring = true; chat.clear(); const v = view(), { can: what, a } = ROLES[shown];
  pick.value = shown; $("dl").innerHTML = what(myDepts().join(" and ")).map(([k, s]) => `<div><dt>${k}</dt><dd>${s}</dd></div>`).join("");
  empty.children[1].textContent = `I read the work ${a} may see and answer from it. I ask before I change anything.`; empty.querySelector("ul")?.remove(); empty.append(createPromptSuggestions(guide?.starters(v) ?? starters(v, page(), place)));
  for (const turn of kept()) {
    if (turn.from === "user") { chat.log.add({ from: "user", text: turn.text }); continue; }
    const reply = chat.log.add({ from: "assistant" }), gone = Object.entries(turn.uses).some(([k, n]) => !(levelOf(k) >= n));
    if (gone) { turns.set(reply, { uses: turn.uses }); reply.append("This answer was about work that has changed hands, was deleted or is no longer open to your role, so it is not shown again."); } else { reply.append(turn.text); dress(reply, turn); }
    if (turn.state === "stopped") reply.stop(); else if (turn.state === "failed") reply.fail(); else reply.finish();
  }
  if (arriving) for (const m of chat.log.messages) m.el.style.animation = "none"; // it was on the page before
  chat.log.announce(""); restoring = false; fresh();
}
const fresh = () => $(".assistant-new").disabled = !chat.log.messages.length;
panel.addEventListener("kx-chat-message-state", e => { fresh(); if (!["thinking", "writing"].includes(e.detail.state)) keep(); });

draw(true); // before the panel listens, or each old reply would count as a new one
initChatPanels();
const opener = document.getElementById("assistant-open");
pick.addEventListener("change", () => { chat.stop(); setRole(pick.value); });
onRole(() => { chat.stop(); shown = role(); draw(); opener?.removeAttribute("data-unread"); chat.log.announce(`Viewing as ${ROLES[shown].a}. This role has a conversation of its own.`); });
/* A page can answer questions of its own first: { answer(prompt, v, { page, place, last }), starters(v) }, as in answers.js. answer() gives null for what it leaves to the others. */
export function guideWith(g) { guide = g; if (!chat.log.messages.length) draw(true); }
let mine = myDepts().join(); onMe(() => { const now = myDepts().join(); if (now === mine) return; mine = now; chat.stop(); draw(); }); // other departments, other answers: what is no longer open to them goes
$(".assistant-new").addEventListener("click", () => {
  chat.stop(); const was = localStorage.getItem(`tasklane.chat.${shown}`), whose = shown; chat.clear(); keep(); fresh(); (matchMedia("(pointer: coarse)").matches ? $(".kx-conversation-log") : input).focus(); // a phone’s keyboard stays down
  showToast({ title: "Conversation cleared", action: { label: "Undo", onAction() { try { localStorage.setItem(`tasklane.chat.${whose}`, was); } catch {} if (shown === whose) draw(); } } });
});
addEventListener("storage", e => { if (e.storageArea === localStorage && (e.key === null || e.key === `tasklane.chat.${shown}`) && !["thinking", "writing"].includes(chat.log.messages.at(-1)?.state)) { draw(); if (!panel.open) opener?.removeAttribute("data-unread"); } });

/* On a phone the panel is the whole screen and above everything, so toasts go into it. */
const seat = () => { const region = document.querySelector(".kx-toast-region"), own = region?.parentElement === panel, full = panel.matches(":modal"); if (region && own !== full) (full ? panel : document.body).append(region); }; // a task that took its place has them now
panel.addEventListener("kx-chat-panel-toggle", seat); phone.addEventListener("change", seat);

/* It stays open from page to page, with what was typed. Not on a phone, where it would cover the page someone just went to. */
const TAB = "tasklane.assistant"; let was = null; try { was = JSON.parse(sessionStorage.getItem(TAB)); } catch {}
if (text(was?.typed, 1000)) setPrompt(form, was.typed);
if (was?.open === true && !phone.matches && opener) { const at = document.activeElement; panel.style.transition = "none"; panel.show(); if (at && at !== document.body) at.focus({ preventScroll: true }); else document.activeElement.blur(); opener.setAttribute("aria-expanded", String(panel.open)); requestAnimationFrame(() => requestAnimationFrame(() => panel.style.transition = "")); const log = $(".kx-conversation-log"); log.scrollTop = log.scrollHeight; }
addEventListener("pagehide", () => {
  if (["thinking", "writing"].includes(chat.log.messages.at(-1)?.state)) keep();
  sessionStorage.setItem(TAB, JSON.stringify({ open: panel.open && !phone.matches, typed: input.value }));
});
