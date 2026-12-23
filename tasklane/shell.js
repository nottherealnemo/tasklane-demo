/* What My tasks and Projects share with the Overview around their content: account, theme, notifications, toasts with Undo,
   search shortcuts, the rail and motion. The Overview still carries its own copy of this. */
import { showToast } from "../components/toast/toast.js";
import { ME, people, av, notes, esc, undos, revert, tasks } from "./data.js";
import { leave } from "./leave.js";
import { offer } from "./undo.js";

export const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

/* Motion. Rows glide to their new place while their card runs to its new height, as one movement.
   Reduced motion (and a hidden tab, where frames stop) goes straight to the end. */
export const still = () => document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches;
export function flow(card, change) {
  if (still()) { change(); return; }
  for (const g of card.querySelectorAll(".ghost")) g.remove();
  const at = () => [...card.querySelectorAll("[data-key]")].filter(n => n.getClientRects().length);
  const was = new Map(at().map(n => [n.dataset.key, n.getBoundingClientRect()])), from = card.offsetHeight;
  for (const n of [card, ...card.querySelectorAll("[data-key]")]) for (const a of n.getAnimations()) if (a.id === "flow") a.cancel(); // a second change picks up from what is on screen
  change();
  const to = card.offsetHeight, now = at().map(n => [n, n.getBoundingClientRect()]); let fresh = 0;
  for (const [n, r] of now) {
    const old = was.get(n.dataset.key);
    if (old === undefined) n.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { id: "flow", duration: 260, delay: Math.min(240, 30 * fresh++), easing: "cubic-bezier(.2,0,0,1)", fill: "backwards" });
    else if (Math.abs(old.top - r.top) > 1 || Math.abs(old.left - r.left) > 1) n.animate([{ transform: `translate(${old.left - r.left}px, ${old.top - r.top}px)` }, { transform: "none" }], { id: "flow", duration: 360, easing: "cubic-bezier(.4,0,.1,1)" });
  }
  resize(card, from, to);
}
function resize(card, from, to) {
  if (Math.abs(from - to) > 1) card.animate([{ height: `${from}px`, overflow: "clip" }, { height: `${to}px`, overflow: "clip" }], { id: "flow", duration: 360, easing: "cubic-bezier(.4,0,.1,1)" });
}
/* When the content is replaced (another project, list to board) nothing glides: the old leaves, then the new draws in, row by row or
   column by column. by: how far and which way it travels. also: single lines that change along with the tasks. */
export function turn(card, change, { by = 12, also = [] } = {}) {
  if (still()) { change(); return; }
  const table = card.querySelector(".tasks"), parts = [table, ...also].filter(n => n.getClientRects().length), box = card.getBoundingClientRect(), from = card.offsetHeight;
  for (const g of card.querySelectorAll(".ghost")) g.remove();
  const ghosts = parts.map(n => {
    const g = n.cloneNode(true), b = n.getBoundingClientRect(), c = getComputedStyle(n); g.classList.add("ghost"); g.inert = true; g.setAttribute("aria-hidden", "true"); g.scrollStart = n.scrollLeft;
    for (const e of [g, ...g.querySelectorAll("[id]")]) e.removeAttribute("id");
    Object.assign(g.style, { left: `${b.left - box.left - card.clientLeft}px`, top: `${b.top - box.top - card.clientTop}px`, width: `${b.width}px`, height: `${b.height}px`, font: c.font, color: c.color }); return g;
  });
  for (const a of card.getAnimations({ subtree: true })) if (a.id === "flow") a.cancel();
  change(); resize(card, from, card.offsetHeight); card.append(...ghosts);
  for (const g of ghosts) { g.scrollLeft = g.scrollStart; g.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateY(${-by}px)` }], { duration: 130, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }).finished.then(() => g.remove(), () => {}); }
  const enter = (n, wait) => n.animate([{ opacity: 0, transform: `translateY(${by}px)` }, { opacity: 1, transform: "none" }], { id: "flow", duration: 340, delay: 130 + Math.min(220, wait), easing: "cubic-bezier(.2,0,0,1)", fill: "backwards" });
  for (const n of also) enter(n, 0);
  if (table.hasAttribute("data-board")) [...table.tBodies].forEach((body, x) => [...body.rows].forEach((row, y) => enter(row, 45 * x + 35 * y))); else [...table.rows].forEach((row, y) => enter(row, 22 * y));
}
export function pulse(n) { n.classList.remove("pulse"); void n.offsetWidth; n.classList.add("pulse"); n.addEventListener("animationend", () => n.classList.remove("pulse"), { once: true }); }

/* Dialogs. `back` answers what gets the focus when it closes. */
const backs = new WeakMap();
export function openDialog(dialog, back, first) { backs.set(dialog, back); dialog.showModal(); first.focus(); }
for (const d of $$("dialog")) d.addEventListener("close", () => backs.get(d)?.()?.focus());

/* Toasts: Kinetic Toast. Undo is a shortcut; every change can also be reversed in the page. */
/* what: the note from data.js of what to take back. It goes along to the next page, where its toast and Ctrl+Z still find it. */
const done = (entry, undo) => { const i = undos.indexOf(entry); if (i < 0) return; undos.splice(i, 1); undo(); showToast({ title: `Undone: ${entry.text}` }); };
let back = () => {}; export const onReturn = f => back = f; // the page's way of showing something it took back for another page
for (const entry of undos) { // made on another page
  const { left } = entry; Object.assign(entry, { left: null, about: tasks.find(t => t.id === entry.what.task), dismiss() {}, run() { done(entry, () => { revert(entry.what); for (const f of redraw) f(); back(entry.what); }); } }); if (left) offer(entry, left);
}
export function toast(text, undo, about, what) {
  if (!undo) { showToast({ title: text }); return; }
  const entry = { text, what, about, run() { done(entry, undo); } };
  for (const o of undos) if (o.about === about) o.dismiss(); // only the newest change to a thing offers Undo in a toast; Ctrl+Z still walks back through all of them
  undos.push(entry); offer(entry);
}
addEventListener("keydown", e => {
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== "z" || !undos.length) return;
  if (e.target.closest?.("input:not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable]") || $("dialog[open]")) return;
  e.preventDefault(); const last = undos.at(-1); last.dismiss(); last.run();
});

/* Search. The page says what its field searches. */
let query = ""; const redraw = [];
export const matches = text => !query || text.toLowerCase().includes(query), searching = () => query;
export const onRedraw = f => redraw.push(f); // the page's own render, for a search or a new name
export function search(text) { if (text !== undefined) $("#q").value = text; query = $("#q").value.trim().toLowerCase(); for (const f of redraw) f(); }
$("#q").addEventListener("input", () => search());
$("#q").addEventListener("keydown", e => { if (e.key === "Escape" && e.target.value) { e.preventDefault(); search(""); } });
addEventListener("keydown", e => {
  const typing = e.target.closest?.("input, select, textarea, [contenteditable]");
  if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" || e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) && !$("dialog[open]")) { e.preventDefault(); $("#q").focus(); $("#q").select(); }
});

/* Notifications: what they are about is on the Overview, which opens it. */
$("#note-list").innerHTML = notes.map((n, i) => `<li><button type="button" data-note="${i}">${av(n.who).replace("<span", '<span aria-hidden="true"')}<span><span>${n.text}</span><small>${n.at}</small></span><span class="dot"><span class="sr">Unread</span></span></button></li>`).join("");
function renderNotes() {
  const n = notes.filter(x => x.unread).length; $("#ping").hidden = !n; $("#read-all").hidden = !n;
  $("#bell").setAttribute("aria-label", `Notifications, ${n ? `${n} new` : "none new"}`);
  notes.forEach((x, i) => { $(`[data-note="${i}"] .dot`).hidden = !x.unread; });
}
$("#read-all").addEventListener("click", () => { for (const n of notes) n.unread = false; renderNotes(); $("[data-note]").focus(); });
$("#note-list").addEventListener("click", e => { const b = e.target.closest("[data-note]"); if (b) leave(`./#note-${b.dataset.note}`); });

/* Account: the same Kinetic Dropdown Menu in the top bar and the sidebar */
const prof = $("#prof"), prf = $("#prof-form"), prErr = $("#pr-err");
function renderProfile() {
  const [name, role] = people[ME];
  for (const n of $$("[data-me=name]")) n.textContent = name; for (const n of $$("[data-me=role]")) n.textContent = role; for (const n of $$("[data-me=initial]")) n.textContent = name[0];
  for (const b of $$(".account > button")) b.setAttribute("aria-label", `Account, ${name}`);
}
function setTheme(v) {
  if (v === "system") { delete document.documentElement.dataset.theme; localStorage.removeItem("tasklane.theme"); } else { document.documentElement.dataset.theme = v; localStorage.setItem("tasklane.theme", v); }
  for (const i of $$("[data-theme-choice]")) i.setAttribute("aria-checked", String(i.dataset.themeChoice === v));
}
for (const m of $$(".account")) m.addEventListener("kx-menu-select", e => {
  const v = e.detail.item.dataset.themeChoice; if (v) { setTheme(v); return; }
  [prf.pname.value, prf.role.value] = people[ME]; prErr.hidden = true; prf.pname.removeAttribute("aria-invalid"); openDialog(prof, () => m.querySelector("button"), prf.pname);
});
$("#prof-cancel").addEventListener("click", () => prof.close());
prf.addEventListener("submit", e => {
  const name = prf.pname.value.trim(); if (!name) { e.preventDefault(); prErr.hidden = false; prf.pname.setAttribute("aria-invalid", "true"); prf.pname.focus(); return; }
  people[ME] = [name, prf.role.value.trim()]; renderProfile(); for (const f of redraw) f(); toast("Profile updated");
});

/* iOS never shrinks dvh for its keyboard: tell the sheets how much of the screen is covered. */
const vv = window.visualViewport;
function keyboard() {
  const covered = innerHeight - vv.height - vv.offsetTop;
  document.documentElement.style.setProperty("--kb", `${vv.scale < 1.01 && covered > 120 ? Math.round(covered) : 0}px`); // less than 120px is a toolbar sliding; a scale is pinch zoom
}
for (const type of ["resize", "scroll"]) vv?.addEventListener(type, keyboard);

/* The rail opens while a mouse is over it, or from a tap on it until a tap elsewhere. Escape closes it, and keyboard focus still in it does not open it again. */
{
  const side = $("#side"), open = (on, mouse) => { side.toggleAttribute("data-open", on); hovered = on && mouse; }; let hovered = false;
  side.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") open(true, true); });
  side.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") open(false); });
  addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") open(side.contains(e.target)); });
  addEventListener("keydown", e => { if (e.key !== "Escape" || e.defaultPrevented) return; open(false); side.toggleAttribute("data-shut", side.contains(document.activeElement)); }); // a menu in the rail takes the first Escape
  side.addEventListener("focusout", e => { if (!side.contains(e.relatedTarget) && document.activeElement !== e.target) side.removeAttribute("data-shut"); }); // not when only the window loses focus
  /* Going to another page with the mouse on the rail: it arrives open, and closes once the mouse is seen elsewhere. Opened by a key or a tap, it closes on arrival. */
  addEventListener("pagehide", () => { if (hovered || !still() && side.offsetWidth > 100) sessionStorage.setItem("tasklane.rail", hovered ? "stay" : "close"); });
  if (side.dataset.open === "close") requestAnimationFrame(() => requestAnimationFrame(() => open(false))); // drawn open once, so it can be seen closing
  else if (side.hasAttribute("data-open")) { hovered = true; addEventListener("pointermove", e => { if (!side.contains(e.target)) open(false); }, { once: true }); }
}

setTheme(localStorage.getItem("tasklane.theme") || "system"); renderProfile(); renderNotes();
