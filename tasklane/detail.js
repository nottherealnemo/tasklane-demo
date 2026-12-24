/* A task, on every page: what it is made of (parts.js), and its comments and activity. It is shown at the side, as a Kinetic Sheet, in a popup in the
   middle, or on a page of its own (task.html), and can be switched from one to the other without losing what was typed or read. On phones it is a sheet from
   the bottom, or the page. In the Inbox it is beside the list (pane). Properties are kept as they are changed; a comment is posted. What was typed but not
   posted waits in the task. */
import { initSheets } from "../components/sheet/sheet.js";
import { initMenus } from "../components/dropdown-menu/dropdown-menu.js";
import { openAlertDialog } from "../components/alert-dialog/alert-dialog.js";
import { canOpenWindow } from "../components/window-layers/window-layers.js";
import { showToast } from "../components/toast/toast.js";
import { initEmojiPickers, openEmojiPicker, emojiName } from "../components/emoji-picker/emoji-picker.js";
import { createLinkCard } from "../components/link-card/link-card.js";
import { esc, fmt, statusName, prioName, points, ME, people, av, tasks, byKey, isDone, historyOf, when, comments, commentsOn, drafts, addComment, editComment, removeComment, removeTask, react, gather, onTalk, onMe } from "./data.js";
import { read, write, person, typed, withFiles, linksIn, quoted } from "./rich.js";
import { name as link, told, member } from "./people.js";
import { MOST, keep as store, discard, filesOf } from "./files.js";
import { PARTS, MORE_PARTS, taskParts, attachments, keyLink, withKeys } from "./parts.js";
import { leave, plainClick } from "./leave.js";
import { undoable } from "./undo.js";

const BOLD = `<svg class="i" data-lucide="letter-b" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 12h9a4 4 0 010 8H7a1 1 0 01-1-1V5a1 1 0 011-1h7a4 4 0 010 8"/></svg>`;
const ITALIC = `<svg class="i" data-lucide="italic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/></svg>`;
const LIST = `<svg class="i" data-lucide="list" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 5h.01"/><path d="M3 12h.01"/><path d="M3 19h.01"/><path d="M8 5h13"/><path d="M8 12h13"/><path d="M8 19h13"/></svg>`;
const NUMBERS = `<svg class="i" data-lucide="list-ordered" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5h10"/><path d="M11 12h10"/><path d="M11 19h10"/><path d="M4 4h1v5"/><path d="M4 9h2"/><path d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02"/></svg>`;
const AT = `<svg class="i" data-lucide="at-sign" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/></svg>`;
const SMILE = `<svg class="i" data-lucide="face-slightly-smiling-plus" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M13.267 2.08a10 10 0 108.653 8.653"/><path d="M15 10V9"/><path d="M16 5h6"/><path d="M16.472 15a6 6 0 01-8.943 0"/><path d="M19 2v6"/><path d="M9 10V9"/></svg>`;
const REPLY = `<svg class="i" data-lucide="reply" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 18v-2a4 4 0 0 0-4-4H4"/><path d="m9 17-5-5 5-5"/></svg>`;
const MORE = `<svg class="i" data-lucide="ellipsis" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>`;
const ORDER = `<svg class="i" data-lucide="arrow-up-down" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/></svg>`;
const TALK = `<svg class="i" data-lucide="message-square" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/></svg>`;
const CLOSE = `<svg data-lucide="x" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
const CODE = `<svg class="i" data-lucide="code" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/></svg>`;
const BLOCK = `<svg class="i" data-lucide="square-code" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m10 9-3 3 3 3"/><path d="m14 15 3-3-3-3"/><rect x="3" y="3" width="18" height="18" rx="2"/></svg>`;
const QUOTE = `<svg class="i" data-lucide="text-quote" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M17 5H3"/><path d="M21 12H8"/><path d="M21 19H8"/><path d="M3 12v7"/></svg>`;
const FACE = `<svg class="i" data-lucide="face-slightly-smiling" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 10V9"/><path d="M16.472 15a6 6 0 01-8.943 0"/><path d="M9 10V9"/><circle cx="12" cy="12" r="10"/></svg>`;
const CLIP = `<svg class="i" data-lucide="paperclip" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/></svg>`;
const HEADING = `<svg class="i" data-lucide="letter-h" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 20V4"/><path d="M6 12H18"/><path d="M6 20V4"/></svg>`, SIDE = `<svg class="i" data-lucide="panel-right" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/></svg>`, POPUP = `<svg class="i" data-lucide="app-window" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M10 4v4"/><path d="M2 8h20"/><path d="M6 4v4"/></svg>`, FULL = `<svg class="i" data-lucide="maximize-2" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 3h6v6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/><path d="M9 21H3v-6"/></svg>`, COPY = `<svg class="i" data-lucide="link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
const BIN = `<svg class="i" data-lucide="trash" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`, SHUT = `<svg class="i" data-lucide="x" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
const LONGEST = 5000, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

/* How a task was last looked at: "side", "popup" or "full". Kept in this browser, as an own choice of this device. */
const VIEWS = [["side", "Side panel", SIDE], ["popup", "Popup", POPUP], ["full", "Full page", FULL]], keptView = () => { const v = localStorage.getItem("tasklane.view"); return VIEWS.some(([k]) => k === v) ? v : "side"; };
const keepView = v => { try { localStorage.setItem("tasklane.view", v); } catch {} }, small = matchMedia("(width < 30em)");
/* What goes along to the next page: { task, anchor, focus }. */
const pack = (name, what) => { try { sessionStorage.setItem(`tasklane.${name}`, JSON.stringify(what)); } catch {} }, unpack = name => { try { return JSON.parse(sessionStorage.getItem(`tasklane.${name}`)); } catch { return null; } finally { sessionStorage.removeItem(`tasklane.${name}`); } };
const projectPage = t => `projects.html#${t.project.toLowerCase().replace(/ /g, "-")}`;

/* full: it is a page. pane: it is part of one. Else it lies over the page, as a dialog. */
const html = (full, pane) => { const tag = pane ? "section" : "dialog", h = full ? "h1" : "h2"; return `<${tag} id="task-sheet" class="kx-sheet" data-side="right" aria-labelledby="ts-t"${pane ? " hidden" : ""}>
  <div class="kx-sheet-panel">
    <header class="kx-sheet-header"><p class="task-id"><a data-id="project"></a><span aria-hidden="true">/</span></p><${h} id="ts-t" tabindex="-1"></${h}>
      <div class="task-tools"><div class="task-views" role="group" aria-label="View">${VIEWS.map(([k, n, icon]) => k === "full" && !full ? `<a class="kx-btn" data-intent="ghost" data-icon data-view="full" title="${n}" aria-label="${n}">${icon}</a>` : `<button class="kx-btn" data-intent="ghost" data-icon type="button" data-view="${k}" title="${n}" aria-label="${n}" aria-pressed="false">${icon}</button>`).join("")}</div>
        <div class="kx-menu" data-kx-menu data-align="end" id="task-more"><button class="kx-btn kx-menu-trigger" data-intent="ghost" data-icon type="button" title="More" aria-label="More" aria-haspopup="menu" aria-expanded="false" aria-controls="task-menu">${MORE}</button><ul class="kx-menu-list" id="task-menu" role="menu" aria-label="More" hidden><li role="none"><button class="kx-menu-item" type="button" role="menuitem" data-do="link">${COPY}Copy link</button></li><li role="none"><button class="kx-menu-item" type="button" role="menuitem" data-do="delete" data-intent="danger">${BIN}Delete task</button></li></ul></div>
        ${pane ? "" : `<button class="kx-btn kx-sheet-close" data-intent="ghost" data-icon type="button" title="Close" aria-label="Close">${SHUT}</button>`}</div></header>
    <div class="kx-sheet-body"><div class="task">${PARTS}<div class="task-rest">${MORE_PARTS}
      <section class="talk" aria-labelledby="talk-t">
        <h3 id="talk-t" tabindex="-1">Comments and activity</h3>
        <div id="talk-new"></div>
        <div class="talk-tell"><p id="talk-hint">Enter to post, Shift+Enter for a new line, @ to mention.</p><p role="status" id="talk-said"></p></div>
        <div class="talk-bar"><div class="talk-show" role="group" aria-label="Show">${[["all", "All"], ["comments", "Comments"], ["activity", "Activity"]].map(([k, n]) => `<button class="kx-btn" data-intent="ghost" type="button" data-show="${k}">${n}</button>`).join("")}</div>
          <button class="kx-btn" data-intent="ghost" type="button" id="talk-order">${ORDER}<span></span></button></div>
        <ol class="thread" id="talk-list"></ol><p class="talk-none" id="talk-none" hidden></p>
      </section>
    </div></div></div>
  </div>
  <ul class="kx-menu-list" id="talk-people" role="listbox" aria-label="People" popover="manual" hidden></ul>
  <div id="talk-emoji" role="dialog" aria-label="Choose an emoji" popover="auto"><div class="kx-emoji-picker" data-kx-emoji-picker></div></div>
</${tag}>`; };
const ALERT = (id, title) => `<dialog id="${id}" class="kx-dialog kx-alert-dialog" data-size="sm" data-tone="danger" role="alertdialog" aria-labelledby="${id}-t" aria-describedby="${id}-d">
  <form method="dialog" class="kx-dialog-panel">
    <header class="kx-alert-dialog-header"><div><h2 id="${id}-t" class="kx-dialog-title">${title}</h2><p id="${id}-d" class="kx-dialog-body"></p></div></header>
    <footer class="kx-dialog-footer kx-alert-dialog-footer"><button class="kx-btn" data-intent="ghost" type="submit" value="cancel" autofocus>Cancel</button><button class="kx-btn" data-intent="danger" type="submit" value="confirm">Delete</button></footer>
  </form>
</dialog>`;

/* Puts a menu above everything, next to its button, so nothing that scrolls cuts it off. */
export function place(panel, at) {
  if (!panel.matches(":popover-open")) { panel.popover ??= "manual"; panel.showPopover(); }
  const w = panel.offsetWidth, h = panel.offsetHeight, end = innerHeight - parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--kb") || 0);
  Object.assign(panel.style, { position: "fixed", right: "auto", bottom: "auto", margin: 0, left: `${Math.max(8, Math.min(at.left, innerWidth - w - 8))}px`, top: `${at.bottom + 4 + h <= end - 8 ? at.bottom + 4 : Math.max(8, at.top - 4 - h >= 8 ? at.top - 4 - h : end - 8 - h)}px` });
}

/* How many comments a task has, after its title. */
export const talkCount = t => { const n = commentsOn(t).length; return n ? `<span class="t-talk">${TALK}<span class="num" aria-hidden="true">${n}</span><span class="sr">, ${n} ${n === 1 ? "comment" : "comments"}</span></span>` : ""; };
/* What a change is called in its toast. */
export const said = (t, next) => next.who && next.who !== t.who ? `Handed “${t.title}” to ${next.who === ME ? "you" : people[next.who][0]}`
  : next.status && next.status !== t.status ? next.status === "done" ? `Completed “${t.title}”` : isDone(t) ? `Reopened “${t.title}”` : `“${t.title}” is now ${statusName(next.status)}`
  : next.project && next.project !== t.project ? `Moved “${t.title}” to ${next.project}` : next.due && next.due !== t.due ? `“${t.title}” is now due ${fmt(next.due)}` : next.title ? `Renamed to “${next.title}”`
  : next.prio ? `“${t.title}” has ${next.prio === "none" ? "no priority" : `the priority ${prioName(next.prio)}`} now` : next.dept ? `Moved “${t.title}” to ${next.dept}` : "start" in next ? next.start ? `“${t.title}” starts ${fmt(next.start)}` : `“${t.title}” has no start date now`
  : "est" in next ? next.est ? `“${t.title}” is estimated at ${points(next.est)}` : `“${t.title}” has no estimate now` : next.labels ? `Labels changed on “${t.title}”` : next.parent ? `${t.key} is now a part of ${next.parent}` : "parent" in next ? `Took ${t.key} out of ${t.parent}` : `Changed “${t.title}”`;

/* On its own page: what came along from the page before, which is where its Back button and the other views lead. */
export function arrived(t) { const came = unpack("full"); if (came?.task !== t.key) return {}; history.replaceState({ ...history.state, from: true }, ""); return { anchor: came.anchor, viewed: came.focus }; }

/* row: what a task was opened from, wherever the page has it now. save: makes a change to the task, says it, and answers what would get the focus through
   its last argument. changed: redraws the page after something was said or done. pane: an element the task is shown in, instead of over the page; full: which is a page of its own.
   Answers open(task, { back, comment, anchor, kept }). anchor: how far it was read. kept: the browser's history already has it. */
export let openTask = () => {}; // by number, for the notifications
export function taskDetail({ row, save, changed, pane, full }) {
  (pane || document.body).insertAdjacentHTML("beforeend", html(full, pane)); document.body.insertAdjacentHTML("beforeend", ALERT("talk-delete", "Delete this comment?") + ALERT("task-delete", "Delete this task?"));
  const sheet = $("#task-sheet"), list = $("#talk-list"), names = $("#talk-people"), picker = $("#talk-emoji"), body = sheet.querySelector(".kx-sheet-body"); initSheets(); initMenus(sheet); initEmojiPickers(sheet);
  if (pane) { sheet.dataset.pane = full ? "full" : ""; sheet.open = false; Object.assign(sheet, { show() { sheet.open = true; sheet.hidden = false; }, close() { sheet.open = false; sheet.hidden = true; } }); }
  let task = null, landing, show = "all", oldest = false, told_ = "";
  const editors = new Map(); // the text fields, by draft key, so a half-typed one survives a redraw
  const still = () => document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Its parts. A change goes through the page, which knows what gets the focus in it once the task is closed. */
  const set = (next, text = said(task, next)) => { if (Object.entries(next).every(([k, v]) => JSON.stringify(task[k]) === JSON.stringify(v))) return; save(task, next, text, to => { if (to?.id !== "page-title" || !landing()?.isConnected) landing = () => to; }); };
  const also = (text, run) => { const what = run(); changed(); undoable(text, what, task, () => { changed(); }); };
  const parts = taskParts({ sheet, get: () => task, set, also, field, tell: text => tell(text), place, still, show(t, e) { if (pane || !plainClick(e)) return; e.preventDefault(); open(t, { back: landing }); } });
  function heading() {
    const at = sheet.querySelector("[data-id=project]"); at.textContent = task.project; at.href = projectPage(task); $("#ts-t").innerHTML = `${task.key}<span class="sr">, ${esc(task.title)}</span>`;
    const a = sheet.querySelector("a[data-view=full]"); if (a) a.href = `task.html?task=${task.key}`; sheet.querySelector("[data-do=delete]").parentElement.hidden = !task.made; if (full) document.title = `${task.key} ${task.title} · Tasklane, a Kinetic example`;
  }
  const signs = () => historyOf(task).map(f => f.id).filter(id => !/^[cde]/.test(id)).join();

  /* Opening, closing, and the ways to look at it. The browser's history gets an entry for each task that is opened over the page, so its Back button closes it. */
  let depth = 0, byBack = false, view = "side";
  function dress(v) { sheet.dataset.side = small.matches ? "bottom" : v === "popup" ? "center" : "right"; view = v === "popup" ? "popup" : "side"; for (const b of sheet.querySelectorAll("[data-view]")) if (b.tagName === "BUTTON") b.setAttribute("aria-pressed", String(b.dataset.view === (full ? "full" : small.matches ? "side" : view))); }
  small.addEventListener("change", () => { if (!pane) dress(view); });
  function open(t, { back = () => row(t), comment, anchor, kept } = {}) {
    if (!pane && !canOpenWindow(sheet)) return; // a question over the page is answered first
    if (!pane && !kept && keptView() === "full" && !sheet.open) { toPage(t, { comment }); return; }
    if (sheet.open) { parts.commit(); shut(); } // the next task takes its place
    if (!pane && !kept) { history.pushState({ ...history.state, task: t.key, depth: ++depth }, ""); }
    const before = sheet.open; task = t; landing = back; show = "all"; editors.clear(); if (!pane && !before) dress(keptView()); if (full) dress("full");
    heading(); $("#talk-new").replaceChildren(field(`c${t.id}`)); $("#talk-said").textContent = ""; told_ = signs(); draw();
    const had = document.activeElement; if (pane) { sheet.show(); had?.focus({ preventScroll: true }); } else if (!before) { sheet.showModal(); seatToasts(sheet); } // in a pane the focus stays in the list
    parts.draw(true); for (const [key, box] of editors) if (key[0] === "d") box.look(); if (!pane || full) scroller().scrollTop = 0; else body.scrollTop = 0; if (!pane) { $("#ts-t").focus({ preventScroll: true }); if (before && !still()) sheet.querySelector(".task").animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,0,0,1)" }); }
    const to = comment && list.querySelector(`[data-key="c-${comment}"]`); if (to) light(to, !pane || full, true); else if (comment) tell("That comment is no longer here."); else if (anchor) goTo(anchor);
  }
  const page = () => $(".scroll"), scroller = () => !pane || !full && getComputedStyle(body).overflowY !== "visible" ? body : getComputedStyle(page()).overflowY === "visible" ? document.scrollingElement : page();
  /* How far it was read: the part at the top, and where that part began. */
  const marksOf = () => [...sheet.querySelectorAll(".task-head, .props, .task-rest > *, #talk-list > li")].filter(n => n.getClientRects().length), topOf = () => { const s = scroller(); return s === document.scrollingElement ? 0 : s.getBoundingClientRect().top; };
  function reading() { const top = topOf(), i = marksOf().findLastIndex(n => n.getBoundingClientRect().top <= top + 1); return scroller().scrollTop < 8 || i < 0 ? null : { i: marksOf()[i].dataset.key || i, y: marksOf()[i].getBoundingClientRect().top - top }; }
  function goTo(at) { const n = typeof at.i === "string" ? list.querySelector(`[data-key="${CSS.escape(at.i)}"]`) : marksOf()[at.i]; if (n) scroller().scrollTop += n.getBoundingClientRect().top - topOf() - Math.max(at.y, 8 - n.offsetHeight); }
  function toPage(t, { comment, ...more } = {}) { pack("full", { task: t.key, ...more }); leave(`task.html?task=${t.key}${comment ? `#comment-${comment}` : ""}`); }
  function look(v) {
    if (v === (full ? "full" : view)) return; parts.commit(); keepView(v); const anchor = reading();
    if (v === "full") toPage(task, { anchor, focus: true });
    else if (full) { pack("open", { task: task.key, anchor }); if (history.state?.from) history.back(); else leave(projectPage(task)); }
    else { dress(v); if (anchor) goTo(anchor); if (picker.matches(":popover-open")) picker.hidePopover(); tell(v === "popup" ? "Shown as a popup" : "Shown at the side"); }
  }
  sheet.querySelector(".task-views").addEventListener("click", e => { const b = e.target.closest("[data-view]"); if (!b || b.tagName === "A" && !plainClick(e)) return; e.preventDefault(); look(b.dataset.view); });
  sheet.querySelector("#task-more").addEventListener("kx-menu-select", e => {
    if (e.detail.item.dataset.do === "link") copy(`task.html?task=${task.key}`);
    else { const n = commentsOn(task).length; $("#task-delete-d").textContent = `“${task.title}”${n ? ` and ${n === 1 ? "its comment" : `its ${n} comments`}` : ""} will be gone for good.`; $("#task-delete").returnValue = ""; openAlertDialog($("#task-delete"), sheet.querySelector("#task-more button")); }
  });
  const copy = to => navigator.clipboard.writeText(new URL(to, location).href).then(() => tell("Link copied"), () => tell("The link could not be copied"));
  $("#task-delete").addEventListener("kx-alert-dialog-confirm", () => { const t = task; for (const c of commentsOn(t)) for (const k of "er") drop(`${k}${c.id}`); drop(`c${t.id}`); drop(`d${t.id}`); removeTask(t); changed(); if (sheet.open) gone(`Deleted “${t.title}”`); });
  function gone(text) { const t = task; showToast({ title: text }); if (full) leave(projectPage(t)); else sheet.close(); }
  sheet.addEventListener("close", () => { // Escape, the close button and the backdrop never lose what was typed
    if (pane) return; parts.commit(); shut(); if (picker.matches(":popover-open")) picker.hidePopover(); seatToasts(document.body); (tasks.includes(task) ? landing() : row(task))?.focus();
    if (/^#task-/.test(location.hash)) history.replaceState(history.state, "", location.pathname + location.search); if (depth && !byBack) history.go(-depth); depth = 0; byBack = false;
  });
  /* The toasts are above the page, so while a dialog is over it they have to be in there to be seen and used. */
  function seatToasts(host) { const region = $(".kx-toast-region"); if (!region || region.parentElement === host) return; if (host.moveBefore) host.moveBefore(region, null); else host.append(region); }
  if (!pane) {
    addEventListener("popstate", e => { const t = byKey(e.state?.task); if (t) { depth = e.state.depth || 1; if (!sheet.open || t !== task) open(t, { kept: true, back: sheet.open ? landing : undefined }); } else if (sheet.open && depth && !/^#task-\d/.test(location.hash)) { byBack = true; sheet.close(); } }); // such an address opens another task instead: linked()
    /* On arrival: the task that was open here before, one that comes from its own page, or one in the address. */
    addEventListener("DOMContentLoaded", () => {
      const want = unpack("open"), was = byKey(history.state?.task), t = byKey(want?.task) || was; if (t) { if (t === was) depth = history.state.depth || 1; else history.pushState({ ...history.state, task: t.key, depth: depth = 1 }, ""); open(t, { kept: true, anchor: want?.anchor }); if (want) sheet.querySelector(`[data-view="${view}"]`).focus(); } else linked();
    });
    addEventListener("hashchange", linked);
  }
  /* An address such as status.html#task-12-3, from before tasks had pages. */
  function linked() { const [, id, c] = location.hash.match(/^#task-(\d+)(?:-(\d+))?$/) || [], t = id && tasks.find(t => t.id === +id); if (t) { const over = sheet.open; if (over) history.replaceState({ ...history.state, task: t.key, depth: ++depth }, ""); if (!over || c || t !== task) open(t, { comment: +c, kept: true }); } else if (id && !t) { history.replaceState(history.state, "", location.pathname + location.search); showToast({ title: "That task is no longer here." }); } }
  addEventListener("pagehide", () => { if (sheet.open) parts.commit(); });

  /* Comments and activity: the task's part of the feed, where a comment is drawn whole with its replies under it. */
  const comment = id => comments.find(c => c.id === id), name = id => id === ME ? "You" : esc(people[id][0]), whose = c => c.who === ME ? "your" : `${esc(people[c.who][0])}’s`;
  const button = (key, label, html, more = "") => `<button class="kx-btn" data-intent="ghost" type="button" data-f="${key}" aria-label="${label}" ${more}>${html}</button>`;
  const menu = (kind, c, label, icon, items) => `<div class="kx-menu" data-kx-menu data-c="${c.id}"><button class="kx-btn kx-menu-trigger" data-intent="ghost" data-icon type="button" data-f="${kind}-${c.id}" title="${label}" aria-label="${label}: ${whose(c)} comment" aria-haspopup="menu" aria-expanded="false" aria-controls="${kind}-${c.id}">${icon}</button><ul class="kx-menu-list" data-kind="${kind}" id="${kind}-${c.id}" role="menu" aria-label="${label}" hidden>${items}</ul></div>`;
  const item = (act, html, more = "") => `<li role="none"><button class="kx-menu-item" type="button" role="menuitem" data-act="${act}" ${more}>${html}</button></li>`;
  function acts(c) {
    const div = document.createElement("div"); div.className = "acts";
    div.innerHTML = `${Object.entries(c.reactions).map(([e, own]) => { const who = own.map(name).join(", "); return `<button class="kx-reaction react" type="button" data-f="r-${c.id}-${e}" data-c="${c.id}" data-emoji="${e}" aria-pressed="${own.includes(ME)}" title="${who}" aria-label="${emojiName(e)}, ${own.length}: ${who}"><span aria-hidden="true">${e}</span><span class="num">${own.length}</span></button>`; }).join("")}${
        button(`add-${c.id}`, `Add a reaction: ${whose(c)} comment`, SMILE, `data-icon data-add="${c.id}" title="Add a reaction" aria-haspopup="dialog" aria-expanded="false"`)}${
        c.parent ? "" : button(`reply-${c.id}`, `Reply to ${whose(c)} comment`, `${REPLY}Reply`, `data-reply="${c.id}"`)}${
        menu("more", c, "More actions", MORE, item("quote", "Quote") + item("link", "Copy link") + (c.who === ME ? item("edit", "Edit") + item("delete", "Delete", 'data-intent="danger"') : ""))}`;
    return div;
  }
  function extras(c) {
    const files = filesOf(c.body), cards = linksIn(c.body).slice(0, 3).map(createLinkCard).filter(Boolean); if (!files.length && !cards.length) return [];
    const div = document.createElement("div"); div.className = "with"; if (files.length) div.append(attachments(files)); div.append(...cards); return [div];
  }
  function draws(c) {
    const li = document.createElement("li"); li.dataset.key = `c-${c.id}`; li.className = "comment";
    li.innerHTML = `<article tabindex="-1" aria-label="${c.parent ? "Reply" : "Comment"} by ${c.who === ME ? "you" : name(c.who)}, ${when(c)}">${av(c.who).replace("<span", '<span aria-hidden="true"')}
      <div><p class="by"><b>${link(c.who)}${c.who === ME ? " (you)" : ""}</b> <small>${when(c)}${c.edited ? ` · edited ${when({ made: c.edited }).replace(/^(Just|Yes)/, w => w.toLowerCase())}` : ""}</small></p><div class="body"></div></div></article>`;
    const said = li.querySelector(".body");
    if (`e${c.id}` in drafts) said.replaceWith(field(`e${c.id}`));
    else {
      said.append(write(c.body, true)); said.after(...extras(c), acts(c)); if (!said.firstChild) said.remove(); // only files
      for (const q of said.querySelectorAll("blockquote[data-who]")) q.insertAdjacentHTML("afterbegin", comment(+q.dataset.from) ? `<button class="from" type="button" data-from="${+q.dataset.from}">${esc(q.dataset.name)}</button>` : `<span class="from">${esc(q.dataset.name)}</span>`);
    }
    if (c.parent) return li;
    const replies = commentsOn(task).filter(r => r.parent === c.id);
    if (replies.length || `r${c.id}` in drafts) {
      const under = document.createElement("div"); under.className = "under"; li.append(under);
      if (replies.length) { under.innerHTML = `<p class="many">${replies.length} ${replies.length === 1 ? "reply" : "replies"} from ${[...new Set(replies.map(r => r.who))].map(id => link(id, id === ME ? "you" : undefined)).join(", ")}</p><ol class="thread"></ol>`; under.lastChild.append(...replies.map(draws)); }
      if (`r${c.id}` in drafts) under.append(field(`r${c.id}`));
    }
    return li;
  }
  function event(f) {
    const li = document.createElement("li"); li.dataset.key = `f-${f.id}`; li.className = "event";
    li.innerHTML = `${av(f.who).replace("<span", '<span aria-hidden="true"')}<p>${withKeys(told(f).replace(/^([^“]*?) a task\b/, "$1 this task"))} <small>${when(f)}</small></p>`; return li;
  }
  function draw() {
    const at = list.contains(document.activeElement) && document.activeElement, had = at && (at.dataset.f || at.closest(".kx-menu")?.querySelector("[data-f]").dataset.f), s = at?.isContentEditable && getSelection(), caret = s && [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset], all = historyOf(task).filter(f => !comment(f.comment)?.parent), shown = all.filter(f => show === "all" || !!f.comment === (show === "comments"));
    list.replaceChildren(...(oldest ? shown.reverse() : shown).map(f => f.comment ? draws(comment(f.comment)) : event(f))); initMenus(list);
    const n = commentsOn(task).length;
    for (const b of $$("[data-show]")) { b.setAttribute("aria-pressed", String(b.dataset.show === show)); if (b.dataset.show === "comments") b.innerHTML = `Comments${n ? ` <span class="num">${n}</span>` : ""}`; }
    $("#talk-order span").textContent = oldest ? "Oldest first" : "Newest first";
    $("#talk-none").hidden = shown.length > 0; $("#talk-none").textContent = show === "activity" ? "No changes to this task yet." : show === "comments" ? "No comments yet. Write the first one above." : "Nothing here yet. Write the first comment above.";
    if (had) list.querySelector(`[data-f="${had}"]`)?.focus({ preventScroll: true }); else if (caret && at.isConnected) { at.focus({ preventScroll: true }); getSelection().setBaseAndExtent(...caret); }
  }

  /* Motion: what stays glides to its place, what is new comes in, one after another. Choosing another view lets the old one go first. */
  const arrive = (n, i) => n.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: Math.min(240, 40 * i), easing: "cubic-bezier(.2,0,0,1)", fill: "backwards" });
  function glide() {
    if (still()) { draw(); return; }
    const at = () => [...list.querySelectorAll("[data-key]")].map(n => [n, n.getBoundingClientRect().top]), was = new Map(at().map(([n, y]) => [n.dataset.key, y])); draw(); let fresh = 0;
    for (const [n, y] of at()) {
      const old = was.get(n.dataset.key);
      if (old === undefined) arrive(n, fresh++);
      else if (n.parentElement === list && Math.abs(old - y) > 1) n.animate([{ transform: `translateY(${old - y}px)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.4,0,.1,1)" }); // replies go along with their comment
    }
  }
  function turn() {
    if (still()) { draw(); return; }
    list.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, fill: "forwards" }).finished.then(a => { draw(); [...list.children].forEach(arrive); a.cancel(); });
  }
  function light(li, focus, middle = focus) {
    const box = li.querySelector("article"); if (focus) box.focus({ preventScroll: true });
    box.scrollIntoView({ block: middle ? "center" : "nearest", behavior: still() ? "instant" : "smooth" }); box.classList.add("pulse"); box.addEventListener("animationend", () => box.classList.remove("pulse"), { once: true });
  }
  let quiet = 0; const tell = text => { clearTimeout(quiet); $("#talk-said").textContent = text; quiet = setTimeout(() => $("#talk-said").textContent = "", 4000); };
  const go = f => list.querySelector(`[data-f="${f}"]`)?.focus();
  const drop = key => { delete drafts[key]; editors.delete(key); };
  const ids = files => files.map(f => f.file), without = (files, keep) => discard(ids(files).filter(f => !ids(keep).includes(f)));
  const lose = key => { without(filesOf(drafts[key] || []), key[0] === "e" ? filesOf(comment(+key.slice(1))?.body || []) : []); drop(key); }; // with the files that are only in it
  const reply = id => { glide(); editors.get(`r${id}`).edit(); };

  $(".talk-show").addEventListener("click", e => { const b = e.target.closest("[data-show]"); if (!b || b.dataset.show === show) return; show = b.dataset.show; for (const o of $$("[data-show]")) o.setAttribute("aria-pressed", String(o === b)); turn(); });
  $("#talk-order").addEventListener("click", () => { oldest = !oldest; $("#talk-order span").textContent = oldest ? "Oldest first" : "Newest first"; turn(); });
  list.addEventListener("click", e => {
    const to = e.target.closest("[data-reply]"), emoji = e.target.closest(".react"), add = e.target.closest("[data-add]"), from = e.target.closest("[data-from]:not(blockquote)");
    if (to) { drafts[`r${to.dataset.reply}`] ??= []; reply(to.dataset.reply); }
    else if (emoji) feel(comment(+emoji.dataset.c), emoji.dataset.emoji);
    else if (add) pickEmoji(add, emoji => feel(comment(+add.dataset.add), emoji), () => add.isConnected && add.focus());
    else if (from) { const li = list.querySelector(`[data-key="c-${from.dataset.from}"]`); if (li) light(li, true); }
  });
  function feel(c, emoji) {
    if (!c) return; const on = react(c, emoji), li = list.querySelector(`[data-key="c-${c.id}"]`), old = li?.querySelector(".acts"); if (!old) return; // only its own row is drawn again: a video in it plays on
    old.replaceWith(acts(comment(c.id))); initMenus(li); go(on || comment(c.id).reactions[emoji] ? `r-${c.id}-${emoji}` : `add-${c.id}`);
    tell(`${emojiName(emoji)} ${on ? "added" : "removed"}`);
  }
  list.addEventListener("kx-menu-select", e => {
    const c = comment(+e.target.dataset.c), { act } = e.detail.item.dataset;
    if (act === "quote") { const id = c.parent || c.id, key = `r${id}`; drafts[key] = withFiles([...(drafts[key] || []).filter(b => b.k !== "files"), quoted(c), { k: "p", of: [[]] }], filesOf(drafts[key] || [])); editors.delete(key); reply(id); }
    else if (act === "edit") { drafts[`e${c.id}`] = c.body; glide(); editors.get(`e${c.id}`).edit(); }
    else if (act === "link") copy(`task.html?task=${task.key}#comment-${c.id}`);
    else if (act === "delete") {
      const n = commentsOn(task).filter(r => r.parent === c.id).length; doomed = c.id;
      $("#talk-delete-d").textContent = `This can’t be undone.${n ? ` Its ${n === 1 ? "reply is" : `${n} replies are`} deleted too.` : ""}`; $("#talk-delete").returnValue = ""; openAlertDialog($("#talk-delete"), e.target.querySelector("button"));
    }
  });
  let doomed = null;
  $("#talk-delete").addEventListener("kx-alert-dialog-confirm", () => {
    const c = comment(doomed); if (!c) return; const li = list.querySelector(`[data-key="c-${c.id}"]`), next = (li.nextElementSibling || li.previousElementSibling)?.querySelector("[data-f]")?.dataset.f || c.parent && `reply-${c.parent}`;
    for (const r of [c, ...commentsOn(task).filter(r => r.parent === c.id)]) { lose(`e${r.id}`); lose(`r${r.id}`); }
    removeComment(c); glide(); changed(); tell("Comment deleted"); if (next && list.querySelector(`[data-f="${next}"]`)) go(next); else $("#talk-t").focus();
  });

  let openList = null;
  sheet.addEventListener("focusin", e => {
    const panel = e.target.closest(".kx-menu-list"); if (!panel || panel === names || panel === openList && panel.matches(":popover-open")) return;
    openList = panel; place(panel, panel.parentElement.getBoundingClientRect()); e.target.focus({ preventScroll: true });
  });
  const inSight = n => { const at = n.getBoundingClientRect(), b = body.getBoundingClientRect(); return n.isConnected && at.bottom > Math.max(0, b.top) && at.top < Math.min(innerHeight, b.bottom) && at; };
  document.addEventListener("scroll", e => { // an open menu follows its button, and closes once that is out of sight. In a pane on a phone it is the page that scrolls
    if (e.target.closest?.("[popover]") || !sheet.open) return;
    if (picking) { const at = inSight(picking.by); if (at) place(picker, at); else picker.hidePopover(); }
    if (!names.hidden) suggest(); if (!openList?.isConnected || openList.hidden) return;
    const trigger = openList.parentElement.querySelector("button"), at = inSight(trigger); if (at) { place(openList, at); return; }
    openList.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" })); trigger.focus({ preventScroll: true }); // Tab is how a Kinetic menu closes without taking the focus back
  }, true);
  /* The emoji: one Kinetic Emoji Picker for reactions and for text. The press that closes it on its own button does not open it again. */
  let picking = null, pressed = null;
  sheet.addEventListener("pointerdown", e => { pressed = picking && e.target.closest("button") === picking.by ? picking.by : null; }, true);
  function pickEmoji(by, use, back) {
    if (pressed === by) { pressed = null; return; }
    picking = { by, use, back }; by.setAttribute("aria-expanded", "true"); place(picker, by.getBoundingClientRect()); openEmojiPicker(picker.firstChild);
  }
  picker.addEventListener("kx-emoji-select", e => { const { use } = picking; picking.back = null; picker.hidePopover(); use(e.detail.emoji); });
  picker.addEventListener("toggle", e => { if (e.newState !== "closed" || !picking) return; const { by, back } = picking; picking = null; by.setAttribute("aria-expanded", "false"); if (picker.contains(document.activeElement) || document.activeElement === document.body || document.activeElement === by) back?.(); });

  /* A text field with its tools. key: "c" and the task for a new comment, "d" and the task for its description, "r" and the comment for a reply, "e" and the comment for an edit. */
  function field(key) {
    if (editors.has(key)) return editors.get(key);
    const kind = key[0], id = +key.slice(1), about = /[re]/.test(kind) && comment(id), label = kind === "d" ? "Description" : kind === "c" ? "New comment" : kind === "r" ? `Reply to ${whose(about)} comment` : "Edit your comment";
    const box = document.createElement("div"); box.className = "write"; box.dataset.kind = kind; editors.set(key, box);
    const tool = (act, name, icon) => `<button class="kx-btn" data-intent="ghost" data-icon type="button" data-tool="${act}" title="${name}" aria-label="${name}"${{ at: "", attach: "", emoji: ' aria-haspopup="dialog" aria-expanded="false"' }[act] ?? ' aria-pressed="false"'}>${icon}</button>`;
    box.innerHTML = `<div class="text" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${label}" ${kind === "d" ? "" : 'aria-describedby="talk-hint"'} aria-autocomplete="list" data-placeholder="${{ r: "Write a reply", d: "What is it about, and when is it done?" }[kind] || "Write a comment"}"></div>
      <div class="held"></div><p class="kx-field-error held-error" role="alert" hidden></p><input type="file" multiple hidden aria-label="Files to attach" />
      <div class="tools"><div role="group" aria-label="Formatting">${kind === "d" ? tool("heading", "Heading", HEADING) : ""}${tool("bold", "Bold", BOLD)}${tool("italic", "Italic", ITALIC)}${tool("code", "Inline code", CODE)}${tool("insertUnorderedList", "Bulleted list", LIST)}${tool("insertOrderedList", "Numbered list", NUMBERS)}${tool("quote", "Quote", QUOTE)}${tool("block", "Code block", BLOCK)}</div>
      <div class="rest"><div role="group" aria-label="Add">${tool("at", "Mention someone", AT)}${tool("emoji", "Add an emoji", FACE)}${kind === "d" ? "" : tool("attach", "Attach files or images", CLIP)}</div><div class="send">${/[re]/.test(kind) ? `<button class="kx-btn" data-intent="ghost" type="button" data-tool="cancel">Cancel</button>` : ""}<button class="kx-btn" data-intent="primary" type="button" data-tool="send">${{ c: "Comment", r: "Reply", e: "Save edit", d: "Done" }[kind]}</button></div></div></div>`;
    const text = box.firstChild, run = (c, v) => { document.execCommand("styleWithCSS", false, false); document.execCommand(c, false, v); };
    /* Making a line a list can throw the caret back to its start, so it is put back by how much text is before it. */
    const places = () => { const s = getSelection().getRangeAt(0); return [[s.startContainer, s.startOffset], [s.endContainer, s.endOffset]].map(([n, i]) => { const r = document.createRange(); r.setStart(text, 0); r.setEnd(n, i); return r.toString().length; }); };
    const restore = at => { const [a, b] = at.map(left => { const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT); let n; while ((n = walk.nextNode()) && left > n.length) left -= n.length; return [n || text, n ? left : 0]; }); getSelection().setBaseAndExtent(...a, ...b); };
    const empty = () => !text.textContent.replace(/[\u200b\s]/g, "") && !text.querySelector("li, .mention, blockquote, pre, h4");
    const IN = { quote: "blockquote", block: "pre", code: "code", heading: "h4" }; // what these tools make
    const all = () => withFiles(read(text), files), keep = () => { const body = all(); if (kind === "c" && !body.length) delete drafts[key]; else drafts[key] = body; if (kind === "d") parts.typed(body); };
    const look = () => { text.toggleAttribute("data-empty", empty()); for (const b of box.querySelectorAll("[aria-pressed]")) {
      const act = b.dataset.tool, inside = IN[act]; b.setAttribute("aria-pressed", String(document.activeElement === text && (inside ? !!around(inside) : document.queryCommandState(act)))); b.disabled = !/^(quote|block)$/.test(act) && !!around("pre") || /List$/.test(act) && !!around("blockquote, h4") || act === "heading" && !!around("blockquote, li");
    } };
    const files = filesOf(drafts[key] || []), held = box.querySelector(".held"), wrong = box.querySelector(".held-error"), chooser = box.querySelector("input");
    text.append(write(drafts[key] || [])); document.execCommand("defaultParagraphSeparator", false, "p"); room(); look(); hold();
    box.edit = () => { text.focus(); const s = getSelection(); s.selectAllChildren(text); s.collapseToEnd(); look(); box.scrollIntoView({ block: "nearest" }); };

    /* Quotes, code blocks and inline code: the browser has no command for these. */
    function around(tag) { const n = getSelection().anchorNode, e = (n?.nodeType === 1 ? n : n?.parentElement)?.closest(tag); return e && text.contains(e) && e; }
    function room() { if (/^(PRE|BLOCKQUOTE)$/.test(text.lastChild?.nodeName)) text.append(write([{ k: "p", of: [[]] }])); } // so there is always a line to go on after one
    const caret = (n, end) => { const s = getSelection(); s.selectAllChildren(n); if (end) s.collapseToEnd(); else s.collapseToStart(); };
    const inline = n => !/^(BR|DIV|P|UL|OL|PRE|BLOCKQUOTE)$/.test(n.nodeName), after = () => text.dispatchEvent(new Event("input", { bubbles: true }));
    function plainAgain(old) { // back to lines
      const box = document.createElement("div"); box.append(old.cloneNode(true)); const next = write([{ k: "p", of: read(box)[0]?.of || [[]] }]).firstChild; old.replaceWith(next); caret(next, true); after();
    }
    function block(act) {
      const old = around("pre, blockquote"); if (old?.matches(IN[act])) { plainAgain(old); return; }
      const MARK = "\ue000", range = getSelection().getRangeAt(0), end = range.cloneRange(); end.collapse(false); end.insertNode(document.createTextNode(MARK)); range.insertNode(document.createTextNode(MARK)); // so the chosen lines can be told apart once they are data
      const nodes = [...text.childNodes], marked = nodes.filter(n => n.textContent.includes(MARK)); let from = nodes.indexOf(marked[0]), to = nodes.indexOf(marked.at(-1));
      while (from > 0 && inline(nodes[from]) && inline(nodes[from - 1])) from--; while (to < nodes.length - 1 && inline(nodes[to]) && inline(nodes[to + 1])) to++;
      const hit = nodes.slice(from, to + 1), box = document.createElement("div"); box.append(...hit.map(n => n.cloneNode(true)));
      const parts = { before: [], chosen: [], after: [] }; let seen = 0;
      for (const { of, ...b } of read(box)) for (const line of of) {
        const marks = line.reduce((n, p) => n + (p.t || "").split(MARK).length - 1, 0), part = parts[seen + marks === 0 ? "before" : seen < 2 ? "chosen" : "after"], clean = line.map(p => p.t ? { ...p, t: p.t.replaceAll(MARK, "") } : p).filter(p => p.at || p.t); seen += marks;
        if (part === parts.chosen) part.push(clean); else if (part.at(-1)?.b === b) part.at(-1).of.push(clean); else part.push({ ...b, b, of: [clean] });
      }
      const next = write([{ k: act === "quote" ? "quote" : "code", of: parts.chosen }]).firstChild; hit[0].before(write(parts.before), next, write(parts.after)); for (const n of hit) n.remove();
      room(); caret(next, true); after();
    }
    function code() {
      const s = getSelection(), range = s.getRangeAt(0), old = around("code"), said = typed(range.cloneContents());
      const step = n => { const gap = document.createTextNode("\u200b"); n.after(gap); s.collapse(gap, 1); }; // a place to type outside of it
      if (old) { const rest = range.cloneRange(); rest.selectNodeContents(old); rest.setStart(range.endContainer, range.endOffset); if (s.isCollapsed && !typed(rest.cloneContents())) step(old); else { const t = document.createTextNode(typed(old)); old.replaceWith(t); s.selectAllChildren(t.parentNode); s.setBaseAndExtent(t, 0, t, t.length); } }
      else if (said.includes("\n")) { block("block"); return; }
      else { const n = document.createElement("code"); n.textContent = said || "\u200b"; range.deleteContents(); range.insertNode(n); if (said) step(n); else s.collapse(n.firstChild, 1); }
      after();
    }
    /* Enter in a quote or code block is a new line in it; on an empty last line it leads out. */
    function newline() {
      const old = around("pre, blockquote"), range = getSelection().getRangeAt(0), part = document.createRange(); part.setStart(old, 0); part.setEnd(range.startContainer, range.startOffset); const before = typed(part.cloneContents());
      part.selectNodeContents(old); part.setStart(range.endContainer, range.endOffset); if (!before.replace(/\n/g, "") && !typed(old).trim()) { plainAgain(old); return; }
      if (!before.endsWith("\n") || typed(part.cloneContents()).trim()) { run("insertLineBreak"); return; }
      const box = document.createElement("div"); box.append(old.cloneNode(true)); const next = write(read(box)), line = write([{ k: "p", of: [[]] }]).firstChild; next.append(line);
      const spare = old.nextSibling; if (spare?.nodeName === "P" && !typed(spare).trim()) spare.remove(); old.replaceWith(next); caret(line); after();
    }

    /* Files: chosen, pasted or dropped. They are put away at once, so they wait in the task along with the text. */
    let busy = 0;
    function hold() { held.replaceChildren(...files.length ? [attachments(files, { waiting: true, remove: f => { const i = files.indexOf(f); files.splice(i, 1); if (kind !== "e" || !filesOf(comment(id).body).some(o => o.file === f.file)) discard([f.file]); keep(); hold(); (held.querySelectorAll("button")[i] || held.querySelector("li:last-child button") || text).focus(); } })] : []); }
    const complain = list => { wrong.hidden = !list.length; wrong.textContent = [...new Set(list)].join(" "); };
    box.attach = async chosen => {
      const list = [...chosen], bad = []; if (!list.length) return; const free = MOST - files.length - busy, take = list.slice(0, Math.max(0, free)); if (take.length < list.length) bad.push(`A comment holds up to ${MOST} files. ${take.length ? `${list.length - take.length} of these ${list.length - take.length === 1 ? "was" : "were"} left out.` : "Remove one first."}`);
      complain([]); busy += take.length; box.setAttribute("aria-busy", "true");
      for (const f of take) {
        try { const [entry, lasts] = await store(f); if (editors.get(key) !== box) { discard([entry.file]); continue; } files.push(entry); if (!lasts) bad.push("This browser does not let the demo keep files, so they are gone when you leave this page."); keep(); hold(); } catch (e) { bad.push(e.message); }
        busy--;
      }
      if (!busy) box.removeAttribute("aria-busy"); complain(bad); look(); if (take.length && !bad.length) tell(take.length === 1 ? "File attached" : `${take.length} files attached`);
    };
    chooser.addEventListener("change", () => { box.attach([...chooser.files]); chooser.value = ""; });
    const cancel = () => { if (kind === "d") { drop(key); parts.written(); return; } lose(key); glide(); go(kind === "r" ? `reply-${id}` : `more-${id}`); };
    function send() {
      if (kind === "d") { keep(); cancel(); return; }
      if (busy) { tell("Wait until the files are attached."); return; }
      const body = all(); if (!body.length) { tell(kind === "e" ? "A comment can’t be empty. Delete it instead." : "Write something first."); text.focus(); return; }
      gather(true); if (editors.get(key) !== box) return; // what it is about was just deleted in another tab: see below
      drop(key);
      if (kind === "e") { if (JSON.stringify(body) !== JSON.stringify(comment(id).body)) editComment({ id }, body); glide(); go(`more-${id}`); tell("Comment saved"); changed(); return; }
      const c = addComment(task, body, kind === "r" ? id : 0); if (show === "activity") show = "all";
      if (kind === "c") $("#talk-new").replaceChildren(field(key)); glide(); changed(); tell(kind === "r" ? "Reply posted" : "Comment posted");
      if (kind === "r") go(`reply-${id}`); else editors.get(key).edit();
      light(list.querySelector(`[data-key="c-${c.id}"]`));
    }

    box.addEventListener("mousedown", e => { if (e.target.closest("[data-tool]")) e.preventDefault(); }); // the text keeps its selection
    box.addEventListener("click", e => {
      const act = e.target.closest("[data-tool]")?.dataset.tool; if (!act) return; if (act === "send") { send(); return; } if (act === "cancel") { cancel(); return; }
      if (document.activeElement !== text) { const s = getSelection(); if (text.contains(s.anchorNode)) text.focus(); else box.edit(); }
      if (act === "attach") { chooser.click(); return; }
      if (act === "emoji") {
        const at = getSelection().getRangeAt(0).cloneRange(), back = () => { text.focus(); getSelection().removeAllRanges(); getSelection().addRange(at); };
        pickEmoji(e.target.closest("button"), emoji => { back(); run("insertText", emoji); }, back); return;
      }
      if (act === "heading") { run("formatBlock", around("h4") ? "p" : "h4"); keep(); look(); return; } if (act === "quote" || act === "block") { block(act); return; } if (act === "code") { code(); return; }
      if (act === "at") { const s = getSelection(), before = s.anchorNode?.nodeType === 3 ? s.anchorNode.data.slice(0, s.anchorOffset) : ""; run("insertText", /\S$/.test(before) ? " @" : "@"); } else { const was = places(); run(act); if (places().join() !== was.join()) restore(was); }
      keep(); look(); suggest();
    });
    text.addEventListener("input", () => { if (empty() && !read(text).length) text.replaceChildren(); keep(); look(); suggest(); });
    let own = false; // the change is this script's
    text.addEventListener("beforeinput", e => {
      if (own) return; const inside = around("pre, blockquote");
      if (/^format(?!Bold|Italic)/.test(e.inputType) || /^format/.test(e.inputType) && around("pre") || e.inputType === "insertFromDrop") e.preventDefault(); // nothing that would not be kept
      else if (inside && /^insert(Paragraph|LineBreak)$/.test(e.inputType)) { e.preventDefault(); own = true; newline(); own = false; }
      else if (inside && e.inputType === "deleteContentBackward" && getSelection().isCollapsed) {
        const r = document.createRange(), at = getSelection(); r.setStart(inside, 0); r.setEnd(at.anchorNode, at.anchorOffset); if (!typed(r.cloneContents())) { e.preventDefault(); plainAgain(inside); }
      }
    });
    text.addEventListener("paste", e => {
      e.preventDefault(); const all = e.clipboardData.getData("text/plain").replace(/\r/g, ""), left = Math.max(0, LONGEST - text.textContent.length), some = all.slice(0, left);
      if (!all && e.clipboardData.files.length) { box.attach(e.clipboardData.files); return; } // an image. Text copied from Word or Excel brings a picture of itself, which is not meant
      if (around("pre")) { const s = getSelection(), r = s.getRangeAt(0), n = document.createTextNode(some); r.deleteContents(); r.insertNode(n); s.collapse(n, n.length); after(); } else run("insertText", some);
      if (all.length > left) tell(`${kind === "d" ? "A description" : "A comment"} holds ${LONGEST.toLocaleString("en-US")} characters. The rest was not pasted.`);
    });
    text.addEventListener("keydown", e => {
      if (e.isComposing) return;
      if (!names.hidden && choose(e)) return;
      if (e.key === "Escape" && kind !== "c") { e.preventDefault(); cancel(); return; }
      if (e.key === "ArrowRight" && getSelection().isCollapsed && around("code")) { const c = around("code"), r = document.createRange(), s = getSelection(); r.selectNodeContents(c); r.setStart(s.anchorNode, s.anchorOffset); if (!typed(r.cloneContents()) && !c.nextSibling?.textContent) { e.preventDefault(); code(); } return; }
      if (e.key !== "Enter") return; const mod = e.ctrlKey || e.metaKey; if (!mod && around("pre, blockquote")) return; const inList = getSelection().anchorNode?.parentElement?.closest("li, .text")?.matches("li") || getSelection().anchorNode?.tagName === "LI";
      if (mod || kind !== "d" && !inList && !e.shiftKey && !matchMedia("(pointer: coarse)").matches) { e.preventDefault(); send(); } // a touch keyboard has no Shift+Enter, so there Enter is a new line
      else if (inList && e.shiftKey && kind !== "d") { e.preventDefault(); run("insertParagraph"); }
    });
    text.addEventListener("blur", () => { shut(); look(); });
    box.look = look; return box;
  }
  /* Files dropped on the task go to the comment under the pointer, or else to the new one. Anywhere else a drop would make the browser leave the page for the file. */
  let over = null; const aim = box => { if (over === box) return; over?.removeAttribute("data-over"); over = box; over?.setAttribute("data-over", ""); };
  for (const type of ["dragover", "drop", "dragleave"]) addEventListener(type, e => {
    if (!sheet.open || !e.dataTransfer?.types.includes("Files")) return; if (type === "dragleave") { if (!e.relatedTarget) aim(null); return; }
    e.preventDefault(); const box = sheet.contains(e.target) ? e.target.closest(".write:not([data-kind=d]), [data-part=files]") || editors.get(`c${task.id}`) : null; if (type === "dragover") { e.dataTransfer.dropEffect = box ? "copy" : "none"; aim(box); return; }
    aim(null); if (box) { box.attach(e.dataTransfer.files); if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: "nearest" }); }
  });
  document.addEventListener("selectionchange", () => { const box = document.activeElement?.closest?.(".write"); if (box) { box.look(); if (!names.hidden) suggest(); } });

  /* @: the team, narrowed while a name is typed. The focus stays in the text; aria-activedescendant says which one Enter takes. */
  let found = null, pick = 0;
  const flat = s => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
  function shut() { if (names.hidden) return; names.hidden = true; names.hidePopover(); found = null; for (const n of $$(".write .text")) { n.removeAttribute("aria-activedescendant"); n.removeAttribute("aria-controls"); } }
  function suggest() {
    const s = getSelection(), n = s.anchorNode, text = n?.parentElement?.closest(".write .text"), typed = text && s.isCollapsed && n.nodeType === 3 && n.data.slice(0, s.anchorOffset).match(/(?:^|[\s\u00a0(])@([\p{L}\p{M}\p{N} \u00a0]{0,30})$/u);
    const q = typed && flat(typed[1].replace(/\u00a0/g, " ")), ids = typed ? Object.keys(people).filter(id => { const full = flat(people[id][0]); return full.startsWith(q) || full.split(" ").some(w => w.startsWith(q)); }) : [];
    if (!ids.length) { shut(); return; }
    if (!found || found.ids.join() !== ids.join()) { pick = 0; tellNames(ids); } found = { ids, node: n, from: s.anchorOffset - typed[1].length - 1, to: s.anchorOffset, text };
    names.innerHTML = ids.map((id, i) => `<li class="kx-menu-item" role="option" id="p-${id}" data-id="${id}" aria-selected="${i === pick}">${member(id)}</li>`).join("");
    names.hidden = false; text.setAttribute("aria-controls", "talk-people"); text.setAttribute("aria-activedescendant", `p-${ids[pick]}`);
    const r = document.createRange(); r.setStart(n, found.from); r.setEnd(n, found.to); place(names, r.getBoundingClientRect()); names.children[pick].scrollIntoView({ block: "nearest" });
  }
  const tellNames = ids => tell(`${ids.length} ${ids.length === 1 ? "person" : "people"}. Up and Down to choose, Enter to mention.`);
  function choose(e) {
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (by) { pick = (pick + by + found.ids.length) % found.ids.length; suggest(); } else if (e.key === "Enter" || e.key === "Tab") mention(found.ids[pick]); else if (e.key === "Escape") shut(); else return false;
    e.preventDefault(); return true;
  }
  function mention(id) {
    const { node, from, to, text } = found, r = document.createRange(), after = document.createTextNode("\u00a0"), who = person(id); shut();
    r.setStart(node, from); r.setEnd(node, to); r.deleteContents(); r.insertNode(after); r.insertNode(who); getSelection().collapse(after, 1); text.dispatchEvent(new Event("input", { bubbles: true })); text.focus();
  }
  names.addEventListener("mousedown", e => e.preventDefault()); // the focus stays in the text
  names.addEventListener("click", e => { const li = e.target.closest("[data-id]"); if (li) mention(li.dataset.id); });

  /* Something changed: the task here, by an undo or on the page, or anything in another tab. What was being typed on one that is gone moves to the new comment. */
  onTalk(elsewhere => {
    if (elsewhere) changed(); if (!sheet.open) return; if (!tasks.includes(task)) { if (elsewhere) gone(`“${task.title}” was deleted in another tab`); return; } // deleted here, the rest follows
    heading(); parts.draw(); const now = signs(), news = now !== told_; told_ = now; if (!elsewhere) { if (news) glide(); return; } const lost = [];
    for (const key of [...editors.keys()]) if (/[re]/.test(key[0]) && !comment(+key.slice(1))) { lost.push(...drafts[key]); drop(key); }
    const key = `c${task.id}`, was = editors.get(key); if (lost.length) { drafts[key] = [...drafts[key] || [], ...lost]; drafts[key] = withFiles(drafts[key], filesOf(drafts[key])); editors.delete(key); was.replaceWith(field(key)); }
    glide(); if (lost.length) { editors.get(key).edit(); tell("That comment was deleted in another tab. What you typed is now a new comment, not posted yet."); }
  });
  /* The signed-in person has another name or photo, chosen in another tab. */
  onMe(() => {
    if (!sheet.open) return; parts.draw();
    for (const box of editors.values()) for (const n of box.querySelectorAll(`.text [data-at="${ME}"]`)) n.textContent = `@${people[ME][0]}`; glide();
  });
  openTask = (id, options) => open(tasks.find(t => t.id === id), options);
  return open;
}
