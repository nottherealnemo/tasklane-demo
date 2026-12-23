/* The tasks, as a list or a board, with the edit panel and the Create task dialog. My tasks and Projects both use it.
   A task can be ticked, changed in place (status, project or person, due date), dragged to another column of the board,
   or opened to edit everything. New ones can be typed straight into a group. Every change can be undone. */
import { initMenus } from "../components/dropdown-menu/dropdown-menu.js";
import { showToast } from "../components/toast/toast.js";
import { esc, day, iso, fmt, TODAY, STATUS, statusName, ME, people, av, PROJECTS, isDone, isLate, change, addTask, revert } from "./data.js";
import { $, $$, still, flow, turn, openDialog, toast, onReturn, pulse } from "./shell.js";

const CHEVRON = `<svg class="i" data-lucide="chevron-down" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>`;
const PLUS = `<svg class="i" data-lucide="plus" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`;
const dueNote = t => isLate(t) ? `${TODAY - t.due} ${TODAY - t.due === 1 ? "day" : "days"} late` : t.due === TODAY ? "Today" : fmt(t.due, { weekday: "short" });
const menu = (id, prop, items) => `<div class="kx-menu" data-kx-menu><button class="kx-btn kx-menu-trigger" data-intent="ghost" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="${prop}-${id}"><span></span>${CHEVRON}</button>
  <ul class="kx-menu-list" id="${prop}-${id}" role="menu" hidden>${items.map(([value, html]) => `<li role="none"><button class="kx-menu-item" type="button" role="menuitemradio" data-prop="${prop}" data-value="${value}">${html}</button></li>`).join("")}</ul></div>`;
const dot = color => `<i class="st-dot" style="background:${color}"></i>`;

/* table: the <table>. third: the property in the third column, "project" or "who". changed: redraws the page (given a movement, with that one).
   created: brings a new task into view. project: the project a new task starts in. */
export function taskList({ table, third, changed, created, project = () => PROJECTS[0].name }) {
  const head = table.tHead, card = table.closest(".card"), rows = new Map(), adders = new Map(); // kept for the life of the page, so focus and half-typed titles survive a redraw
  let board = new URLSearchParams(location.search).get("layout") === "board";
  const thirds = () => third === "who" ? Object.entries(people).map(([id, [n]]) => [id, esc(n)]) : PROJECTS.map(p => [p.name, p.name]);

  function row(t) {
    let tr = rows.get(t.id);
    if (!tr) {
      tr = document.createElement("tr"); tr.dataset.key = `t-${t.id}`; tr.setAttribute("role", "row"); tr.task = t; rows.set(t.id, tr);
      tr.innerHTML = `<td role="cell" class="t-check"><label class="kx-check"><input type="checkbox" class="kx-check-input"><span class="kx-check-box" aria-hidden="true"></span></label></td>
        <th role="rowheader" scope="row" class="t-name"><button type="button" class="t-open" aria-haspopup="dialog"></button></th>
        <td role="cell" class="t-third">${menu(t.id, third, thirds())}</td>
        <td role="cell" class="t-status">${menu(t.id, "status", STATUS.map(([n, k, c]) => [k, dot(c) + n]))}</td>
        <td role="cell" class="t-due"><button class="kx-btn t-when" data-intent="ghost" type="button" aria-haspopup="dialog"><b></b> <small></small></button><input type="date" class="sr" tabindex="-1" aria-hidden="true" min="2026-08-01" max="2026-12-31"></td>`;
      initMenus(tr);
    }
    const $r = s => tr.querySelector(s), [name, , color] = STATUS.find(s => s[1] === t.status), what = third === "who" ? people[t.who][0] : t.project;
    tr.classList.remove("pulse"); tr.toggleAttribute("data-done", isDone(t)); tr.toggleAttribute("data-late", isLate(t));
    $r(".kx-check-input").checked = isDone(t); $r(".kx-check-input").setAttribute("aria-label", `Completed: ${t.title}`);
    $r(".t-open").textContent = t.title;
    const set = (cell, label, html, value) => {
      $r(`${cell} .kx-menu-trigger`).setAttribute("aria-label", label); $r(`${cell} .kx-menu-trigger > span`).innerHTML = html; $r(`${cell} .kx-menu-list`).setAttribute("aria-label", label);
      for (const i of tr.querySelectorAll(`${cell} [data-value]`)) i.setAttribute("aria-checked", String(i.dataset.value === value));
    };
    if (third === "who") $r(`.t-third [data-value="${ME}"]`).textContent = people[ME][0]; // the profile can be renamed
    set(".t-third", `${third === "who" ? "Assigned to" : "Project"}: ${what}, ${t.title}`, (third === "who" ? av(t.who).replace("<span", '<span aria-hidden="true"') : "") + esc(what), t[third]);
    set(".t-status", `Status: ${name}, ${t.title}`, dot(color) + name, t.status);
    const note = isDone(t) ? "" : dueNote(t); $r(".t-when b").textContent = fmt(t.due); $r(".t-when small").textContent = note; $r(".t-due input").value = iso(t.due);
    $r(".t-when").setAttribute("aria-label", `Due ${fmt(t.due)}${note && `, ${note}`}, ${t.title}`);
    return tr;
  }

  /* groups: [name, tasks, what a task typed into it starts with]. A board shows its empty columns too: they are places to drop. */
  const shown = () => [...table.querySelectorAll('tr[data-key^="t-"]')];
  function render(groups) {
    const had = document.activeElement;
    for (const list of table.querySelectorAll("[popover]")) list.removeAttribute("popover"); // moving a row closes its menu's popover
    table.toggleAttribute("data-board", board); for (const b of $$("[data-layout]")) b.setAttribute("aria-pressed", String((b.dataset.layout === "board") === board));
    table.replaceChildren(head, ...groups.filter(([, list]) => board || list.length).map(([name, list, preset]) => {
      const body = document.createElement("tbody"); body.setAttribute("role", "rowgroup"); body.dataset.group = name; body.preset = preset;
      body.innerHTML = `<tr role="row" class="group" data-key="g-${name}"><th role="rowheader" scope="rowgroup" colspan="5">${name} <span class="num">${list.length}</span></th></tr>`;
      body.append(...list.map(row)); if (preset) body.append(adder(name, preset)); return body;
    }));
    if (table.contains(had)) had.focus({ preventScroll: true }); // moving a row drops its focus
  }
  $("#layout").addEventListener("click", e => {
    const b = e.target.closest("[data-layout]"); if (!b || (b.dataset.layout === "board") === board) return; board = !board;
    const q = new URLSearchParams(location.search); board ? q.set("layout", "board") : q.delete("layout");
    history.replaceState(history.state, "", location.pathname + (q.size ? `?${decodeURIComponent(q)}` : "") + location.hash); changed(turn);
  });

  /* Focus is never left out of sight. Rows are measured where they will be, not where they are on their way there. */
  const low = () => { const nav = $("#side").getBoundingClientRect(); return nav.top > 0 ? nav.top : innerHeight; }; // the tab bar covers the end of the window
  function pane() { // the part of the tasks that shows
    const s = $(".scroll").getBoundingClientRect(), b = table.getBoundingClientRect(); return { left: Math.max(0, b.left), right: Math.min(innerWidth, b.right), top: Math.max(0, s.top), bottom: Math.min(s.bottom, low()) };
  }
  function inSight(tr) { // all of it; on the board its column too
    const col = tr.parentElement, c = col.getBoundingClientRect(), p = pane(), top = c.top + tr.offsetTop - col.offsetTop;
    return (!board || c.left >= p.left - 1 && c.right <= p.right + 1) && top >= p.top && top + tr.offsetHeight <= p.bottom;
  }
  function land(to) {
    to.focus({ preventScroll: true }); const tr = to.closest("tr"), c = tr?.parentElement.getBoundingClientRect(), b = table.getBoundingClientRect();
    if (board && tr && (c.left < b.left || c.right > b.right)) table.scrollBy({ left: c.left - b.left - 4, behavior: still() ? "instant" : "smooth" });
    setTimeout(() => { if (document.activeElement === to && (tr ? !inSight(tr) : to.getBoundingClientRect().top < 0)) (tr || to).scrollIntoView({ block: "nearest", inline: "nearest" }); }, still() ? 0 : 400); // once the card has its new height
  }
  /* After a change the focus stays where you are working: on the task if it kept its place (or is still in sight on the board), else on the one that took it. */
  function apply(t, next, text, part, { later, follow } = {}) {
    const was = rows.get(t.id), column = was.parentElement?.dataset.group, cards = col => [...col?.querySelectorAll('tr[data-key^="t-"]') || []], place = (board ? cards(was.parentElement) : shown()).indexOf(was), focus = tr => tr?.querySelector(part) || $("#page-title");
    const what = change(t, next); changed();
    const own = rows.get(t.id), col = board && [...table.tBodies].find(b => b.dataset.group === column), list = board ? cards(col) : shown();
    const keep = own.isConnected && (list.indexOf(own) === place || board && (follow || inSight(own)));
    const to = !keep && !list.length && col?.querySelector(".add :is(button, input):not([hidden])") || focus(keep ? own : list[Math.min(place, list.length - 1)]);
    if (later) later(to); else land(to);
    toast(text, () => { revert(what); changed(); const tr = rows.get(t.id); land(tr.isConnected ? focus(tr) : $("#page-title")); }, t, what);
  }
  onReturn(({ task }) => { const tr = rows.get(task); if (tr?.isConnected) land(tr.querySelector(".t-open")); });
  const said = (t, next) => next.who && next.who !== t.who ? `Handed “${t.title}” to ${next.who === ME ? "you" : people[next.who][0]}`
    : next.status && next.status !== t.status ? next.status === "done" ? `Completed “${t.title}”` : isDone(t) ? `Reopened “${t.title}”` : `“${t.title}” is now ${statusName(next.status)}`
    : next.project && next.project !== t.project ? `Moved “${t.title}” to ${next.project}` : `“${t.title}” is now due ${fmt(next.due)}`;
  const move = (t, next, part, how) => { if (Object.entries(next).some(([k, v]) => t[k] !== v)) apply(t, next, said(t, next), part, how); };

  table.addEventListener("change", e => {
    const t = e.target.closest("tr").task; if (!t) return;
    if (e.target.type === "checkbox") move(t, { status: e.target.checked ? "done" : t.was || "progress" }, ".kx-check-input");
    else if (e.target.value) move(t, { due: day(e.target.value) }, ".t-when");
  });
  table.addEventListener("kx-menu-select", e => { const { prop, value } = e.detail.item.dataset; move(e.target.closest("tr").task, { [prop]: value }, `.t-${prop === "status" ? prop : "third"} .kx-menu-trigger`); });
  table.addEventListener("click", e => {
    const tr = e.target.closest("tr"); if (e.target.closest(".t-open")) edit(tr.task); else if (e.target.closest(".t-when")) tr.querySelector(".t-due input").showPicker();
  });
  /* An open menu goes above everything, so neither the board's sideways scroll nor the end of the page cuts it off. */
  let openList = null;
  function placeMenu() {
    const list = openList; if (!list?.isConnected || list.hidden) { openList = null; return; }
    const at = list.parentElement.getBoundingClientRect(), full = list.scrollHeight + list.offsetHeight - list.clientHeight, below = low() - at.bottom - 12, above = at.top - 12;
    const up = full > below && above > below, room = Math.max(88, up ? above : below), h = Math.min(full, room); // in a short window it takes the roomier side and scrolls
    Object.assign(list.style, { position: "fixed", right: "auto", bottom: "auto", margin: 0, maxHeight: full > room ? `${room}px` : "", overflowY: full > room ? "auto" : "", overscrollBehavior: "contain",
      left: `${Math.max(8, Math.min(at.left, innerWidth - list.offsetWidth - 8))}px`, top: `${up ? at.top - h - 4 : at.bottom + 4}px` });
  }
  table.addEventListener("focusin", e => {
    const list = e.target.closest(".kx-menu-list"); if (!list || list === openList && list.matches(":popover-open")) return;
    if (!list.matches(":popover-open")) { list.popover = "manual"; list.showPopover(); } openList = list; placeMenu(); e.target.focus({ preventScroll: true }); e.target.scrollIntoView({ block: "nearest" });
  });
  /* Its button scrolled away: the menu closes rather than follow it out of sight, and the focus goes to the nearest task's same button that shows. */
  function leaveMenu() {
    const trigger = openList?.isConnected && !openList.hidden && openList.parentElement.querySelector(".kx-menu-trigger"); if (!trigger) return;
    const p = pane(), mid = n => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = mid(trigger); if (x > p.left && x < p.right && y > p.top && y < p.bottom) return;
    const shows = n => { const r = n.getBoundingClientRect(); return r.width && r.left >= p.left - 1 && r.right <= p.right + 1 && r.top >= p.top && r.bottom <= p.bottom; }, far = n => { const [a, b] = mid(n); return Math.hypot(a - x, b - y); };
    const [near] = [...table.querySelectorAll(`.${trigger.closest("td").classList[0]} .kx-menu-trigger`)].filter(shows).sort((a, b) => far(a) - far(b));
    openList.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" })); (near || $(".nav [aria-current]")).focus({ preventScroll: true }); // Tab is how a Kinetic menu closes without taking the focus back
  }
  for (const type of ["scroll", "resize"]) addEventListener(type, e => { if (e.target !== openList) { leaveMenu(); placeMenu(); } }, true);

  /* Quick add: a title typed at the end of a group makes a task with that group's value. Enter keeps the field open for the next one. */
  function adder(name, preset) {
    let tr = adders.get(name);
    if (!tr) {
      tr = document.createElement("tr"); tr.className = "add"; tr.dataset.key = `a-${name}`; tr.setAttribute("role", "row"); adders.set(name, tr);
      tr.innerHTML = `<td role="cell" colspan="5"><button class="kx-btn" data-intent="ghost" type="button" aria-label="New task in ${name}">${PLUS}New task</button><input class="kx-input" maxlength="80" placeholder="Task title, then Enter" aria-label="Title of the new task in ${name}" enterkeyhint="done" hidden></td>`;
      const [button, input] = tr.firstChild.children, inSight = () => tr.scrollIntoView({ block: "nearest", inline: "nearest" }), open = on => { button.hidden = on; input.hidden = !on; (on ? input : button).focus({ preventScroll: true }); inSight(); };
      button.addEventListener("click", () => open(true));
      input.addEventListener("keydown", e => {
        if (e.key === "Escape") { e.preventDefault(); input.value = ""; open(false); return; }
        const title = input.value.trim(); if (e.key !== "Enter" || e.isComposing) return; e.preventDefault(); if (!title) return;
        const p = tr.preset; input.value = ""; make(title, p.project || project(), p.due || TODAY + 2, p.status, () => input); input.focus({ preventScroll: true }); setTimeout(() => { if (document.activeElement === input) inSight(); }, 380); // once the card has grown
      });
      input.addEventListener("blur", () => setTimeout(() => { if (!input.value.trim() && document.activeElement !== input && document.hasFocus()) { button.hidden = false; input.hidden = true; } })); // a half-typed title stays
    }
    tr.preset = preset; return tr;
  }
  function make(title, projectName, due, status, back) {
    const [t, what] = addTask(title, projectName, due, status); changed(); created(t); const tr = rows.get(t.id); pulse(tr); tr.scrollIntoView({ block: "nearest", inline: "nearest" });
    toast(`Task “${t.title}” created`, () => { revert(what); rows.delete(t.id); changed(); const to = back(); (to.isConnected && !to.hidden ? to : $("#new-task")).focus(); }, t, what);
    return tr;
  }

  /* Board: drag a card to another column. A mouse starts at once; a finger holds for a moment first, so swiping still scrolls. The status menu does the same without dragging. */
  let drag = null, dropped = false;
  const over = (x, y) => document.elementFromPoint(x, y)?.closest("tbody[data-group]");
  function lift() { drag.on = true; drag.end = table.scrollWidth - table.clientWidth; /* before the card itself makes the board wider */ drag.tr.setAttribute("data-dragging", ""); table.setPointerCapture(drag.id); }
  function hover() {
    if (!drag) return; const { tr, x, y, x0, y0, left0 } = drag;
    tr.style.transform = `translate(${x - x0 + table.scrollLeft - left0}px, ${y - y0}px)`; const to = over(x, y);
    for (const b of table.tBodies) b.toggleAttribute("data-over", b === to && b !== drag.from);
  }
  function edge() { // near a side the board scrolls along
    if (!drag?.on) return; const r = table.getBoundingClientRect(), by = drag.x > r.right - 40 ? 8 : drag.x < r.left + 40 ? -8 : 0; if (by) { table.scrollLeft = Math.min(drag.end, table.scrollLeft + by); hover(); } requestAnimationFrame(edge);
  }
  function drop(cancel) {
    if (!drag) return; const { tr, on, from, x, y, timer } = drag, to = on && !cancel && over(x, y); clearTimeout(timer); drag = null;
    if (!on) return; dropped = true; setTimeout(() => dropped = false); for (const b of table.tBodies) b.removeAttribute("data-over");
    const settle = () => { tr.removeAttribute("data-dragging"); tr.style.transform = ""; };
    const status = to && to !== from && STATUS.find(s => s[0] === to.dataset.group)?.[1];
    if (status) { landed = settle; move(tr.task, { status }, ".t-open", { follow: true }); } else flow(card, settle);
  }
  let landed = null; // let go of the card inside the redraw, so it glides from the hand to its place
  table.addEventListener("pointerdown", e => {
    if (drag || !board || e.button || !e.target.closest(".t-open")) return; /* one card at a time: a second finger is ignored */ const tr = e.target.closest("tr");
    drag = { tr, id: e.pointerId, from: tr.parentElement, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, left0: table.scrollLeft };
    if (e.pointerType === "touch") drag.timer = setTimeout(() => { lift(); hover(); edge(); }, 280);
  });
  table.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return; const far = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > (drag.timer ? 10 : 4);
    if (!drag.on) { if (!far) return; if (drag.timer) { clearTimeout(drag.timer); drag = null; return; } lift(); edge(); }
    drag.x = e.clientX; drag.y = e.clientY; hover();
  });
  const ended = cancel => e => { if (e.pointerId === drag?.id) drop(cancel); };
  table.addEventListener("pointerup", ended()); table.addEventListener("pointercancel", ended(true)); table.addEventListener("lostpointercapture", e => { if (e.target === table) ended(true)(e); });
  table.addEventListener("touchmove", e => { if (drag?.on) e.preventDefault(); }, { passive: false });
  table.addEventListener("contextmenu", e => { if (drag) e.preventDefault(); }); // a long press is a drag here
  table.addEventListener("click", e => { if (dropped) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  addEventListener("keydown", e => { if (e.key === "Escape" && drag?.on) { e.preventDefault(); drop(true); } });

  /* Edit panel: Kinetic Sheet, on the right, or at the bottom on phones */
  const sheet = $("#task-sheet"), sf = $("#task-form-edit"), fields = ["title", "status", "project", "due", "who", "note"]; let editing = null, landing, saved;
  sf.status.innerHTML = STATUS.map(([n, k]) => `<option value="${k}">${n}</option>`).join(""); sf.project.innerHTML = PROJECTS.map(p => `<option>${p.name}</option>`).join("");
  const values = () => Object.fromEntries(fields.map(k => [k, sf[k].value]));
  const valuesOf = t => ({ ...Object.fromEntries(fields.map(k => [k, t[k]])), due: iso(t.due) });
  const problem = (k, on) => { $(`#e-${k}`).hidden = !on; if (on) sf[k].setAttribute("aria-invalid", "true"); else sf[k].removeAttribute("aria-invalid"); };
  function edit(t, draft = valuesOf(t)) {
    editing = t; saved = false; landing = () => rows.get(t.id)?.isConnected ? rows.get(t.id).querySelector(".t-open") : $("#page-title");
    sheet.dataset.side = matchMedia("(width < 30em)").matches ? "bottom" : "right";
    sf.who.innerHTML = Object.entries(people).map(([id, [n]]) => `<option value="${id}">${esc(n)}${id === ME ? " (you)" : ""}</option>`).join("");
    for (const k of fields) sf[k].value = draft[k]; problem("title"); problem("due");
    openDialog(sheet, () => landing(), sf.title);
  }
  $("#task-cancel").addEventListener("click", () => { saved = true; sheet.close(); });
  sf.addEventListener("submit", e => {
    const t = editing, v = values(); v.title = v.title.trim(); v.note = v.note.trim(); const due = day(v.due);
    problem("title", !v.title); problem("due", Number.isNaN(due));
    if (!v.title || Number.isNaN(due)) { e.preventDefault(); (v.title ? sf.due : sf.title).focus(); return; }
    saved = true; if (fields.every(k => v[k] === valuesOf(t)[k])) return;
    const text = v.who !== t.who || v.status !== t.status ? said({ ...t, title: v.title }, v) : `Saved changes to “${v.title}”`;
    apply(t, { ...v, due }, text, ".t-open", { later: to => landing = () => to });
  });
  sheet.addEventListener("close", () => { // Escape, the close button and the backdrop never lose what was typed
    const t = editing, draft = values(); if (saved || fields.every(k => draft[k] === valuesOf(t)[k])) return;
    showToast({ title: `“${t.title}” was closed without saving`, action: { label: "Keep editing", onAction: () => edit(t, draft) } });
  });

  /* Create task dialog, as on the Overview */
  const dlg = $("#dlg"), form = $("#task-form"), title = $("#f-title"), err = $("#f-err");
  form.project.innerHTML = PROJECTS.map(p => `<option>${p.name}</option>`).join("");
  let made = null;
  $("#new-task").addEventListener("click", e => { const b = e.currentTarget; form.reset(); form.project.value = project(); err.hidden = true; title.removeAttribute("aria-invalid"); made = null; openDialog(dlg, () => made || b, title); });
  $("#cancel").addEventListener("click", () => dlg.close());
  form.addEventListener("submit", e => {
    if (!title.value.trim()) { e.preventDefault(); err.hidden = false; title.setAttribute("aria-invalid", "true"); title.focus(); return; }
    made = make(title.value.trim(), form.project.value, day(form.due.value) || TODAY, "todo", () => $("#new-task")).querySelector(".t-open");
  });
  return { get board() { return board; }, render(groups) { landed?.(); landed = null; render(groups); } };
}
