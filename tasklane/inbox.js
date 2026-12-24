/* The bell on every page: a Kinetic Popover with the newest of the Inbox. One about a comment opens the task here, at that comment.
   visit: how this page shows the others. It also keeps the number at Inbox in the navigation. */
import { closePopover } from "../components/popover/popover.js";
import { ME, esc, inbox, isHere, when, markRead, onTalk } from "./data.js";
import { plain } from "./rich.js";
import { openTask } from "./detail.js";
import { name, pic } from "./people.js";
import { leave } from "./leave.js";
import "./requests.js"; // its notifications
import "./meetings.js"; // Undo of what was changed on the Meetings page

const $ = s => document.querySelector(s);
const short = s => { const all = [...s]; return all.length > 120 ? `${all.slice(0, 119).join("").trimEnd()}…` : s; };
/* What a notification says of the comment: how it starts. */
export const excerpt = n => n.body ? `<span class="excerpt">${esc(short(plain(n.body)))}</span>` : "";
/* Its words, with the person in them as a link. What opens it lies over the rest of the row, and is called what the row says. */
export const line = n => n.by ? `<b>${name(n.by, n.by === ME ? "You" : undefined)}</b> ${n.rest}` : n.text;
export const called = n => `${n.unread ? "Unread: " : ""}${n.text.replace(/<[^>]+>/g, "")}`;
let here = null; export const onNotice = f => here = f; // the Inbox shows every one in its own list
export function notices(visit) {
  const list = $("#note-list"), pop = $("#notes"), link = $('.nav a[href^="inbox.html"]'), count = link.querySelector(".count"); let only = false; // only the mentions
  $(".notes-head").insertAdjacentHTML("afterend", `<div class="notes-show" role="group" aria-label="Show">${["All", "Mentions"].map((name, i) => `<button class="kx-btn" data-intent="ghost" type="button" data-only="${i || ""}">${name}</button>`).join("")}</div>`);
  list.insertAdjacentHTML("afterend", `<a class="kx-btn notes-all" data-intent="ghost" href="inbox.html">Open inbox</a>`);
  function draw() {
    const all = inbox().filter(isHere), fresh = all.filter(n => n.unread), mentions = n => n.kind === "mention", had = list.contains(document.activeElement) && document.activeElement.dataset.note;
    list.innerHTML = all.filter(n => !only || mentions(n)).map(n => `<li><button class="note-open" type="button" data-note="${n.id}" aria-label="${called(n)}"></button><div class="note">${pic(n.who)}<div><span>${line(n)}</span>${excerpt(n)}<small>${when(n)}</small></div><span class="dot"${n.unread ? "" : " hidden"}></span></div></li>`).join("") || `<li class="notes-none">${only ? "No mentions." : "Nothing new."}</li>`;
    for (const b of pop.querySelectorAll("[data-only]")) { const own = !!b.dataset.only, n = fresh.filter(n => !own || mentions(n)).length; b.setAttribute("aria-pressed", String(own === only)); b.innerHTML = `${own ? "Mentions" : "All"}${n ? ` <span class="num">${n}<span class="sr"> unread</span></span>` : ""}`; }
    $("#ping").hidden = $("#read-all").hidden = !fresh.length; $("#bell").setAttribute("aria-label", `Notifications, ${fresh.length ? `${fresh.length} new` : "none new"}`);
    count.textContent = fresh.length || ""; link.setAttribute("aria-label", fresh.length ? `Inbox, ${fresh.length} unread` : "Inbox"); sessionStorage.setItem("tasklane.unread", count.textContent); // so the next page has it from the first frame
    if (had) (list.querySelector(`[data-note="${had}"]`) || list.querySelector("button"))?.focus();
  }
  $("#read-all").addEventListener("click", () => { markRead(...inbox().filter(isHere)); (list.querySelector("button") || pop.querySelector("[data-only]")).focus(); });
  pop.addEventListener("click", e => {
    const b = e.target.closest("[data-only]"); if (!b || !!b.dataset.only === only) return; only = !only; draw();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) [...list.children].forEach((n, i) => n.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: Math.min(240, 40 * i), easing: "cubic-bezier(.2,0,0,1)", fill: "backwards" }));
  });
  pop.addEventListener("kx-popover-toggle", e => { if (e.detail.open) draw(); }); // the times move on
  list.addEventListener("click", e => {
    const b = e.target.closest("[data-note]"); if (!b) return; const n = inbox().find(n => n.id === b.dataset.note); markRead(n); closePopover(pop);
    if (here) here(n); else if (n.comment) openTask(n.task, { comment: n.comment, back: () => $("#bell") }); else if (n.request) leave(`requests.html#REQ-${n.request}`); else visit(n);
  });
  onTalk(draw); draw();
}
