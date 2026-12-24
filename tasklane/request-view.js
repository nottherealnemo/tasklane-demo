/* A request, on its own page and in the Inbox: what is asked, the answer to it, who does it and how far it is; and the dialogs to make, change or decline one.
   Who sees which button follows from their departments: the one that is asked answers, the one that asks can change or withdraw it. */
import { initMenus } from "../components/dropdown-menu/dropdown-menu.js";
import { statusIcon } from "../components/status-icon/status-icon.js";
import { ME, DEPTS, people, team, PROJECTS, tasks, byKey, day, iso, fmt, esc, when, TODAY, onTalk, revert } from "./data.js";
import { $, openDialog, toast, onRedraw } from "./shell.js";
import { place } from "./detail.js";
import { chooseTask, keyLink, withKeys } from "./parts.js";
import { name, pic } from "./people.js";
import { clean } from "./kept.js";
import { badgeLink } from "./depts.js";
import { STATES, stateName, DEALS, LONG, myDepts, membersOf, dealOf, taskOf, request, keyOf, isOpen, isLate, isAsked, isAsking, didIt, change, addRequest, taskFor } from "./requests.js";

const CHEVRON = `<svg class="i" data-lucide="chevron-down" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>`;
const ICON = { waiting: `<svg class="i" data-lucide="clock" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`, accepted: `<svg class="i" data-lucide="thumbs-up" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/><path d="M7 10v12"/></svg>`, progress: statusIcon("progress"), done: statusIcon("done"), declined: `<svg class="i" data-lucide="x" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`, withdrawn: `<svg class="i" data-lucide="archive" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>` };
export const state = key => `<span class="state">${ICON[key]}${stateName(key)}</span>`;
export const dueOf = r => `${fmt(r.due)}${isLate(r) ? `, ${TODAY - r.due} ${TODAY - r.due === 1 ? "day" : "days"} late` : isOpen(r) && r.due === TODAY ? ", today" : ""}`;
const projectLink = d => `<a href="projects.html#${d.project.toLowerCase().replace(/ /g, "-")}">${esc(d.name)}</a>`;
const names = () => Object.entries(people).map(([id, [n]]) => [id, `${n}${id === ME ? " (you)" : ""}`]);
export const taskOptions = now => `<option value="">None</option>${PROJECTS.map(p => `<optgroup label="${esc(p.name)}">${tasks.filter(t => t.project === p.name).map(t => `<option value="${t.key}"${t.key === now ? " selected" : ""}>${t.key} ${esc(t.title)}</option>`).join("")}</optgroup>`).join("")}`;
const options = (list, now) => list.map(([v, n]) => `<option value="${esc(v)}"${v === now ? " selected" : ""}>${esc(n)}</option>`).join("");

const field = (id, label, html, more = "") => `<div class="kx-field"${more}><label class="kx-field-label" for="${id}">${label}</label>${html}</div>`, error = (id, text) => `<span class="kx-field-error" id="${id}" hidden>${text}</span>`;
const DIALOGS = `<dialog id="ask" class="kx-dialog" aria-labelledby="ask-t" data-close-on-overlay="false"><form method="dialog" class="kx-dialog-panel" novalidate>
    <h2 id="ask-t" class="kx-dialog-title"></h2>
    <div class="kx-fieldset">
      <div class="row">${field("a-from", "From", `<select class="kx-select" id="a-from" name="from"></select>`)}${field("a-to", "To", `<select class="kx-select" id="a-to" name="to"></select>`)}</div>
      ${field("a-title", "What do you need?", `<input class="kx-input" id="a-title" name="title" maxlength="${LONG.title}" required autocomplete="off" placeholder="e.g. Confirm the price for the clinics" aria-describedby="a-err" />${error("a-err", "Say what you need.")}`)}
      ${field("a-why", "Details (optional)", `<textarea class="kx-textarea" id="a-why" name="why" rows="4" maxlength="${LONG.why}"></textarea>`)}
      <div class="row">${field("a-due", "Needed by", `<input class="kx-input" id="a-due" name="due" type="date" min="${iso(TODAY)}" max="2026-12-31" required aria-describedby="a-err2" />${error("a-err2", "Choose a day from today to Dec 31.")}`)}${field("a-who", "Assign to", `<select class="kx-select" id="a-who" name="who"></select>`)}</div>
      <div class="row">${field("a-task", "Task", `<select class="kx-select" id="a-task" name="task"></select>`)}${field("a-deal", "Deal", `<select class="kx-select" id="a-deal" name="deal"></select>`)}</div>
    </div>
    <footer class="kx-dialog-footer"><button class="kx-btn" data-intent="ghost" type="button" data-cancel>Cancel</button><button class="kx-btn" data-intent="primary" type="submit" value="send"></button></footer>
  </form></dialog>
  <dialog id="decline" class="kx-dialog" data-size="sm" aria-labelledby="dec-t" data-close-on-overlay="false"><form method="dialog" class="kx-dialog-panel" novalidate>
    <h2 id="dec-t" class="kx-dialog-title">Decline this request</h2>
    <div class="kx-fieldset">${field("dec-why", "Reason", `<textarea class="kx-textarea" id="dec-why" name="why" rows="3" maxlength="${LONG.note}" required aria-describedby="dec-err"></textarea>${error("dec-err", "Give a reason, so they know what to do next.")}`)}</div>
    <footer class="kx-dialog-footer"><button class="kx-btn" data-intent="ghost" type="button" data-cancel>Cancel</button><button class="kx-btn" data-intent="primary" type="submit" value="decline">Decline</button></footer>
  </form></dialog>`;
document.body.insertAdjacentHTML("beforeend", DIALOGS);
const ask = $("#ask"), form = ask.querySelector("form"), refuse = $("#decline"), no = refuse.querySelector("form");
const wrong = (input, on) => { const e = $(`#${input.getAttribute("aria-describedby")}`); e.hidden = !on; if (on) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid"); return on; };
for (const d of [ask, refuse]) d.querySelector("[data-cancel]").addEventListener("click", () => d.close());

/* r: the request to change, or none for a new one. sent(r, what): it was. */
let sending = null;
function lists() { // who can be asked, and who is there, follow from the departments that were chosen
  const from = form.from.value, to = form.to.value; form.to.innerHTML = options(DEPTS.filter(d => d !== from).map(d => [d, d]), to); const who = form.who.value;
  form.who.innerHTML = options([["", "Whoever is free"], ...names().filter(([id]) => team[id].depts.includes(form.to.value))], who);
}
export function askFor(r, back, sent) {
  form.reset(); sending = { r, sent }; $("#ask-t").textContent = r ? "Change this request" : "Ask another department"; form.querySelector("[type=submit]").textContent = r ? "Save" : "Send request";
  form.from.innerHTML = options((r ? [r.from] : myDepts()).map(d => [d, d])); form.to.innerHTML = options([[r?.to || "", ""]], r?.to); form.who.innerHTML = options([[r?.who || "", ""]], r?.who); lists(); form.to.disabled = !!r; form.who.disabled = !!r && !isAsked(r); // once asked, who does it is up to them
  form.title.value = r?.title || ""; form.why.value = r?.why || ""; form.due.min = iso(Math.min(TODAY, r?.due ?? TODAY)); form.due.value = iso(r?.due ?? TODAY + 5); form.task.innerHTML = taskOptions(r?.task); form.deal.innerHTML = options([["", "None"], ...DEALS.map(d => [d.id, d.name])], r?.deal || "");
  wrong(form.title, false); wrong(form.due, false); openDialog(ask, back, form.title);
}
form.addEventListener("change", e => { if (e.target === form.from || e.target === form.to) lists(); else if (e.target === form.task && !form.deal.value) form.deal.value = DEALS.find(d => d.project === byKey(form.task.value)?.project)?.id || ""; });
form.title.addEventListener("input", () => wrong(form.title, false));
form.addEventListener("submit", e => {
  const due = form.due.value ? day(form.due.value) : 0, bad = [wrong(form.title, !clean(form.title.value, LONG.title)) && form.title, wrong(form.due, !(due >= day(form.due.min) && due <= day(form.due.max))) && form.due].find(Boolean); if (bad) { e.preventDefault(); bad.focus(); return; }
  const { r, sent } = sending, now = r && request(r.id), next = { title: clean(form.title.value, LONG.title), why: form.why.value, due, who: form.who.value, task: form.task.value, deal: form.deal.value };
  if (r) { if (now && Object.entries(next).some(([k, v]) => now[k] !== v)) sent(now, change(now, next, "edited")); } else sent(...addRequest({ ...next, from: form.from.value, to: form.to.value }));
});
let declining = null;
function decline(r, back, sent) { no.reset(); declining = { r, sent }; wrong(no.why, false); openDialog(refuse, back, no.why); }
no.why.addEventListener("input", () => wrong(no.why, false));
no.addEventListener("submit", e => { const note = clean(no.why.value, LONG.note); if (wrong(no.why, !note)) { e.preventDefault(); no.why.focus(); return; } const r = request(declining.r.id); if (r) declining.sent(r, change(r, { status: "declined" }, "declined", { note })); });

/* box: where it is shown. done: after a change, to redraw the page. Answers show(id), or show(0) for none. */
export function requestView(box, done = () => {}) {
  let id = 0, drawn = "";
  const get = () => request(id), focus = f => (box.querySelector(`[data-f="${f}"]`) || box.querySelector("h2"))?.focus({ preventScroll: true });
  const item = (key, v, html, on) => `<li role="none"><button class="kx-menu-item" type="button" role="menuitemradio" aria-checked="${on}" data-set="${key}" data-value="${esc(v)}">${html}</button></li>`;
  const menu = (key, label, now, html, items) => `<div class="kx-menu" data-kx-menu><button class="kx-btn kx-menu-trigger" data-intent="secondary" type="button" data-f="${key}" aria-haspopup="menu" aria-expanded="false" aria-controls="rq-${key}" aria-label="${label}: ${esc(items.find(i => i[0] === now)?.[1] ?? "none")}"><span>${html}</span>${CHEVRON}</button><ul class="kx-menu-list" id="rq-${key}" role="menu" aria-label="${label}" hidden>${items.map(([v, n, shown = esc(n)]) => item(key, v, shown, v === now)).join("")}</ul></div>`;
  const button = (f, text, intent = "secondary") => `<button class="kx-btn" data-intent="${intent}" type="button" data-f="${f}">${text}</button>`;
  function draw() {
    const r = get(); if (!r) { box.innerHTML = ""; drawn = ""; return; } const t = taskOf(r), d = dealOf(r), mine = isAsked(r), ours = isAsking(r), busy = ["accepted", "progress", "done"].includes(r.status);
    const now = JSON.stringify([r, t && [t.title, t.status], mine, ours, people, r.log.map(when)]); if (now === drawn) return; drawn = now; const had = box.contains(document.activeElement) && document.activeElement.dataset.f;
    const members = [...new Set([...membersOf(r.to), ...r.who ? [r.who] : []])], row = (n, html) => `<div><dt>${n}</dt><dd>${html}</dd></div>`, who = id => name(id, `${pic(id)}<span>${esc(people[id][0])}</span>`);
    const buttons = [mine && r.status === "waiting" && button("accept", "Accept", "primary") + button("decline", "Decline"), mine && r.status === "declined" && button("accept", "Accept after all"), mine && ["accepted", "progress"].includes(r.status) && button("done", "Mark as done", "primary") + button("decline", "Decline"),
      ours && isOpen(r) && button("edit", "Change") + button("withdraw", "Withdraw"), ours && ["declined", "withdrawn"].includes(r.status) && button("again", "Ask again")].filter(Boolean).join("");
    const reason = r.status === "declined" && r.log.findLast(e => e.did === "declined");
    box.innerHTML = `<h2 tabindex="-1">${esc(r.title)}</h2>${r.why ? `<p class="why">${withKeys(esc(r.why))}</p>` : ""}
      ${reason ? `<p class="reason"><b>${name(reason.who, reason.who === ME ? "You" : undefined)} declined:</b> ${withKeys(esc(reason.note || "No reason given."))}</p>` : ""}
      ${buttons ? `<div class="answers">${buttons}</div>` : ""}${isOpen(r) && !mine ? `<p class="hint">Only ${esc(r.to)} can answer it.</p>` : ""}
      <dl class="facts">${row("Status", mine && busy ? menu("status", "Status", r.status, state(r.status), STATES.filter(([, k]) => ["accepted", "progress", "done"].includes(k)).map(([n, k]) => [k, n, state(k)])) : state(r.status))}
        ${row("Assigned to", mine && isOpen(r) ? menu("who", "Assigned to", r.who, r.who ? `${pic(r.who)}${esc(people[r.who][0])}` : "Nobody yet", [["", "Nobody yet"], ...members.map(id => [id, people[id][0], `${pic(id)}${esc(people[id][0])}${id === ME ? " (you)" : ""}`])]) : r.who ? who(r.who) : "Nobody yet")}
        ${row("Needed by", `<span${isLate(r) ? " data-late" : ""}>${dueOf(r)}</span>`)}${row("From", badgeLink(r.from))}${row("To", badgeLink(r.to))}${row("Asked by", who(r.by))}</dl>
      <section aria-labelledby="rq-t"><h3 id="rq-t">Task</h3>${t ? `<p class="on-task">${keyLink(t, `${t.key} ${esc(t.title)}`)} <span class="state">${statusIcon(t.status)}${{ todo: "To do", progress: "In progress", review: "In review", done: "Completed" }[t.status]}</span></p>` : `<p class="hint">Not linked to a task.</p>`}
        ${mine || ours ? `<div class="answers">${button("task", t ? "Change task" : "Link a task")}${t ? button("untask", "Remove link") : ""}${!t && mine && ["accepted", "progress"].includes(r.status) ? menu("make", "Create a task in", "", "Create a task in…", PROJECTS.map(p => [p.name, p.name])).replace(": none", "") : ""}</div>` : ""}</section>
      <section aria-labelledby="rq-d"><h3 id="rq-d">Deal</h3>${d ? `<p class="on-task">${projectLink(d)}</p>` : `<p class="hint">Not linked to a deal.</p>`}${mine || ours ? `<div class="answers">${menu("deal", "Deal", r.deal, d ? "Change deal" : "Link a deal", [["", "None"], ...DEALS.map(o => [o.id, o.name])])}</div>` : ""}</section>
      <section aria-labelledby="rq-h"><h3 id="rq-h">History</h3><ul class="feed">${[...r.log].reverse().map(e => `<li>${pic(e.who)}<div><p><b>${name(e.who, e.who === ME ? "You" : undefined)}</b> ${esc(didIt(e))}</p>${e.note ? `<p class="quote">${esc(e.note)}</p>` : ""}</div><small>${when(e)}</small></li>`).join("")}</ul></section>`;
    initMenus(box); if (had) focus(had);
  }
  /* Says what was done, with Undo. */
  function tell(r, what, text, f) { done(); draw(); focus(f); toast(text, () => { revert(what); done(); draw(); if (get()) focus(f); }, `request-${r.id}`, what); }
  const set = (r, next, did, text, f, more) => tell(r, change(r, next, did, more), text, f);
  box.addEventListener("click", e => {
    const f = e.target.closest("button[data-f]")?.dataset.f, r = get(); if (!f || !r) return; const back = () => box.querySelector(`[data-f="${f}"]`) || box.querySelector("h2"), on = `“${r.title}”`;
    if (f === "accept") set(r, { status: "accepted", who: r.who || ME }, "accepted", `Accepted ${on}`, "status"); else if (f === "done") set(r, { status: "done" }, "done", `Marked ${on} as done`, "status");
    else if (f === "decline") decline(r, back, (r, what) => setTimeout(() => tell(r, what, `Declined ${on}`, "accept"))); else if (f === "edit") askFor(r, back, (r, what) => setTimeout(() => tell(r, what, "Request changed", "edit")));
    else if (f === "withdraw") set(r, { status: "withdrawn" }, "withdrawn", `Withdrew ${on}`, "again"); else if (f === "again") set(r, { status: "waiting" }, "waiting", `Asked ${r.to} again`, "withdraw");
    else if (f === "task") chooseTask("Link a task", tasks.filter(t => t.key !== r.task), t => { const r = get(); if (r) set(r, { task: t.key }, "task", `Linked to ${t.key}`, "task"); }, back); else if (f === "untask") set(r, { task: "" }, "task", "Task link removed", "task");
  });
  box.addEventListener("kx-menu-select", e => {
    const { set: key, value } = e.detail.item.dataset, r = get(); if (!key || r[key] === value) return;
    if (key === "status") set(r, { status: value }, value, `“${r.title}” is now ${stateName(value).toLowerCase()}`, key); else if (key === "deal") set(r, { deal: value }, "deal", value ? `Linked to ${DEALS.find(d => d.id === value).name}` : "Deal link removed", key);
    else if (key === "who") set(r, { who: value }, ...value ? ["assigned", `Handed “${r.title}” to ${value === ME ? "you" : people[value][0]}`, key, { to: value }] : ["freed", `Nobody has “${r.title}” now`, key]);
    else if (key === "make") { const [t, what] = taskFor(r, value); tell(r, what, `Task ${t.key} created`, "task"); }
  });
  /* Its menus are above everything, so nothing that scrolls cuts them off. */
  let open = null;
  box.addEventListener("focusin", e => { const list = e.target.closest(".kx-menu-list"); if (!list || list === open && list.matches(":popover-open")) return; open = list; place(list, list.parentElement.getBoundingClientRect()); e.target.focus({ preventScroll: true }); });
  document.addEventListener("scroll", e => { if (open?.isConnected && !open.hidden && !open.contains(e.target)) place(open, open.parentElement.getBoundingClientRect()); }, true);
  onTalk(draw); onRedraw(draw);
  return n => { id = n; drawn = ""; draw(); box.scrollTop = 0; box.hidden = !n; };
}
