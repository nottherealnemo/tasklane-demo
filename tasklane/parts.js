/* What a task is made of, above its comments: title, properties, description, sub-tasks, checklist, connected tasks, links and files. Everything is
   changed in place and kept at once; there is nothing to save. A section is only there once it holds something; the row under the description adds one.
   What was typed into one of the small fields but not entered yet waits in drafts, like a half-written comment. */
import { initMenus } from "../components/dropdown-menu/dropdown-menu.js";
import { initCommandPalettes } from "../components/command-palette/command-palette.js";
import { initImageViewers } from "../components/image-viewer/image-viewer.js";
import { statusIcon } from "../components/status-icon/status-icon.js";
import { esc, day, iso, fmt, TODAY, FIRST, LAST, STATUS, statusName, PRIO, EST, LABELS, DEPTS, prioName, points, ME, people, team, PROJECTS, tasks, byKey, isDone, isLate, isLink, partsOf, waitsFor, holdsUp, nearTo, canHold, addTask, change, drafts } from "./data.js";
import { clean } from "./kept.js";
import { write } from "./rich.js";
import { name as link, pic, member } from "./people.js";
import { badge } from "./depts.js";
import { asksOf, stateName, keyOf } from "./requests.js";
import { keep as store, urlOf, sizeOf, kindOf } from "./files.js";

const CHEVRON = `<svg class="i" data-lucide="chevron-down" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>`, PLUS = `<svg class="i" data-lucide="plus" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`, REMOVE = `<svg class="i" data-lucide="x" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`, LINK = `<svg class="i" data-lucide="link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`, CLIP = `<svg class="i" data-lucide="paperclip" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/></svg>`, LIST = `<svg class="i" data-lucide="list-checks" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/></svg>`, TREE = `<svg class="i" data-lucide="list-tree" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 5h13"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="M3 10a2 2 0 0 0 2 2h3"/><path d="M3 5v12a2 2 0 0 0 2 2h3"/></svg>`, NEAR = `<svg class="i" data-lucide="workflow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/></svg>`, DOWNLOAD = `<svg class="i" data-lucide="download" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></svg>`;
const FILE = `<svg data-lucide="file" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/></svg>`;
const SIGNAL = { urgent: `<svg class="i" data-lucide="triangle-exclamation-point" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`, high: `<svg class="i" data-lucide="signal-high" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 20h.01"/><path d="M7 20v-4"/><path d="M12 20v-8"/><path d="M17 20V8"/></svg>`, medium: `<svg class="i" data-lucide="signal-medium" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 20h.01"/><path d="M7 20v-4"/><path d="M12 20v-8"/></svg>`, low: `<svg class="i" data-lucide="signal-low" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 20h.01"/><path d="M7 20v-4"/></svg>`, none: `<svg class="i" data-lucide="minus" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14"/></svg>` };

const prioMark = key => `${SIGNAL[key]}${prioName(key)}`;
/* A task by its number, as a link. Text from work.js, and what people type, gets one where it names a task there is. */
export const keyLink = (t, html = t.key, more = "") => `<a class="key" href="task.html?task=${t.key}" data-task="${t.key}" title="${esc(t.title)}" draggable="false" ${more}>${html}</a>`;
export const withKeys = html => html.replace(/\b[A-Z]{3}-\d{1,6}\b/g, key => { const t = byKey(key); return t ? keyLink(t) : key; });

/* Files of a task or a comment. Names and addresses are only ever set as text or through URL objects. remove: takes one away. waiting: they are still being written about, so they are small and not opened. */
export function attachments(files, { remove, waiting } = {}) {
  const ul = document.createElement("ul"); ul.className = "kx-attachments"; ul.setAttribute("aria-label", "Files"); if (remove) ul.dataset.size = "sm"; ul.dataset.kxImageViewer = "";
  ul.append(...files.map(f => {
    const li = document.createElement("li"); li.className = "kx-attachment"; const use = f.w > 0 && f.h > 0;
    if (use) { li.dataset.kind = "image"; li.innerHTML = `<a class="kx-attachment-image"><img></a>`; const img = li.querySelector("img"); img.alt = f.name; li.firstChild.dataset.name = f.name; if (!remove) Object.assign(img.style, { width: `min(${+f.w}px, var(--kx-attachment-image-height) * ${f.w / f.h})`, aspectRatio: `${+f.w} / ${+f.h}` }); }
    else li.innerHTML = `<span class="kx-attachment-icon">${FILE}</span><span class="kx-attachment-text"><span class="kx-attachment-name"></span><span class="kx-attachment-meta"></span></span>${waiting ? "" : `<a class="kx-btn" data-intent="ghost" title="Download">${DOWNLOAD}</a>`}`;
    const says = meta => { li.querySelector(".kx-attachment-name").textContent = li.querySelector(".kx-attachment-name").title = f.name; li.querySelector(".kx-attachment-meta").textContent = meta; }; if (!use) says(`${kindOf(f)} · ${sizeOf(f)}`);
    const set = url => {
      const a = li.querySelector("a");
      if (!url) { const x = li.querySelector("button"); li.dataset.state = "missing"; delete li.dataset.kind; li.innerHTML = `<span class="kx-attachment-icon">${FILE}</span><span class="kx-attachment-text"><span class="kx-attachment-name"></span><span class="kx-attachment-meta"></span></span>`; says("No longer in this browser"); if (x) li.append(x); return; }
      if (a) a.href = url; if (use) a.firstChild.src = url; else if (a) { a.download = f.name; a.setAttribute("aria-label", `Download ${f.name}`); }
    };
    if (remove) { const x = document.createElement("button"); x.type = "button"; x.className = "kx-btn"; x.dataset.intent = "ghost"; x.title = "Remove"; x.setAttribute("aria-label", `Remove ${f.name}`); x.innerHTML = REMOVE; x.addEventListener("click", () => remove(f)); li.append(x); }
    const url = urlOf(f.file); if (typeof url === "string") set(url); else url.then(set); return li;
  })); initImageViewers({ querySelectorAll: () => [ul] }); return ul;
}

/* A search through the tasks: a Kinetic Command Palette, made anew each time. use: gets the one that was chosen. */
export function chooseTask(title, list, use, back) {
  const groups = PROJECTS.map(p => [p.name, list.filter(t => t.project === p.name)]).filter(([, own]) => own.length);
  const wrap = document.createElement("div"); wrap.innerHTML = `<dialog class="kx-command-palette task-find" data-kx-command-palette aria-label="${title}"><div class="kx-command-palette-panel">
    <input class="kx-command-palette-input" type="text" role="combobox" aria-expanded="true" aria-controls="find-list" aria-autocomplete="list" aria-label="${title}" placeholder="${title}…" autocomplete="off" autofocus />
    <div id="find-list" class="kx-command-palette-list" role="listbox" aria-label="Tasks">${groups.map(([name, own], i) => `<div class="kx-command-palette-group" role="group" aria-labelledby="find-${i}"><div class="kx-command-palette-group-label" id="find-${i}">${esc(name)}</div>${own.map(t => `<div class="kx-command-palette-item" role="option" data-command="${t.key}" data-keywords="${esc(people[t.who][0])}"><span class="kx-command-palette-item-label">${esc(t.title)}</span><span class="kx-command-palette-item-hint">${t.key}</span></div>`).join("")}</div>`).join("")}</div>
    <p class="kx-command-palette-empty" role="status" hidden>No task matches “<span data-query></span>”.</p></div></dialog>`;
  document.body.append(wrap); initCommandPalettes(wrap); const dialog = wrap.firstChild; let chosen = null;
  dialog.addEventListener("kx-command", e => { chosen = byKey(e.detail.command); });
  dialog.addEventListener("close", () => setTimeout(() => { wrap.remove(); back()?.focus(); if (chosen) use(chosen); })); dialog.showModal();
}

export const PARTS = `
  <div class="task-head"><p class="task-up" hidden></p><textarea class="bare" id="t-title" rows="1" maxlength="80" aria-label="Title" aria-describedby="e-title" autocomplete="off" enterkeyhint="done"></textarea><p class="kx-field-error" id="e-title" hidden>A task needs a title.</p></div>
  <section class="props" aria-label="Properties"><dl></dl><p class="kx-field-error" id="e-dates" role="alert" hidden></p></section>`;
export const MORE_PARTS = `
  <section class="part" data-part="desc"><div class="part-head"><h3>Description</h3><button class="kx-btn" data-intent="ghost" type="button" data-f="desc">Edit</button></div><div class="desc"></div></section>
  <div class="part-add" role="group" aria-label="Add to this task">
    <button class="kx-btn" data-intent="secondary" type="button" data-add-part="subs">${TREE}Sub-task</button><button class="kx-btn" data-intent="secondary" type="button" data-add-part="steps">${LIST}Checklist</button>
    <div class="kx-menu" data-kx-menu><button class="kx-btn kx-menu-trigger" data-intent="secondary" type="button" data-f="near" aria-haspopup="menu" aria-expanded="false" aria-controls="near-menu">${NEAR}Connect</button><ul class="kx-menu-list" id="near-menu" role="menu" aria-label="Connect a task" hidden>${[["blocked", "Waits for…"], ["holds", "Is needed by…"], ["near", "Related to…"]].map(([k, n]) => `<li role="none"><button class="kx-menu-item" type="button" role="menuitem" data-near="${k}">${n}</button></li>`).join("")}</ul></div>
    <button class="kx-btn" data-intent="secondary" type="button" data-add-part="links">${LINK}Link</button><button class="kx-btn" data-intent="secondary" type="button" data-add-part="files">${CLIP}File</button><input type="file" multiple hidden aria-label="Files to attach to the task" />
  </div>
  ${[["subs", "Sub-tasks", true], ["steps", "Checklist", true], ["near", "Connected tasks"], ["asks", "Requests"], ["links", "Links"], ["files", "Files"]].map(([k, n, bar]) => `<section class="part" data-part="${k}" aria-labelledby="part-${k}" hidden><div class="part-head"><h3 id="part-${k}" tabindex="-1">${n}</h3>${bar ? `<span class="part-count num"></span><div class="kx-progress" data-size="sm"><div class="kx-progress-track" role="progressbar" aria-label="${n} completed" aria-valuemin="0" aria-valuemax="100"><div class="kx-progress-bar"></div></div></div>` : ""}</div><div class="part-list"></div><div class="part-new"></div></section>`).join("")}
  <p class="kx-field-error part-error" role="alert" hidden></p>`;

/* sheet: what holds all of it. get: the task. set(next, text): changes it, with Undo. also(text, run): changes something else, the same way; run answers the note of what to take back.
   show(t): another task was chosen. field: the text field of detail.js. */
export function taskParts({ sheet, get, set, also, show, field, tell, place, still }) {
  const $ = s => sheet.querySelector(s), part = k => $(`[data-part="${k}"]`), title = $("#t-title"), props = $(".props dl"), wrong = $(".part-error"), chooser = $(".part-add input");
  const drawn = new Map(); let adding = new Set(); // what was drawn last, so what did not change is left alone; and the small fields that are open
  const grow = n => { n.style.height = "auto"; n.style.height = `${n.scrollHeight + n.offsetHeight - n.clientHeight}px`; };
  const again = (key, sign, draw) => { const s = JSON.stringify(sign); if (drawn.get(key) === s) return false; drawn.set(key, s); draw(); return true; };

  /* Properties: a button with the value, and a Kinetic Dropdown Menu to change it. */
  const row = (key, name, html) => `<div data-prop="${key}"><dt>${name}</dt><dd>${html}</dd></div>`;
  const pick = (key, name, now, items, html) => row(key, name, `<div class="kx-menu" data-kx-menu><button class="kx-btn kx-menu-trigger" data-intent="ghost" type="button" data-f="${key}" aria-haspopup="menu" aria-expanded="false" aria-controls="m-${key}" aria-label="${name}: ${esc(items.find(i => String(i[0]) === String(now))[1])}"><span>${html}</span>${CHEVRON}</button><ul class="kx-menu-list" id="m-${key}" role="menu" aria-label="${name}" hidden>${items.map(([v, text, shown = esc(text)]) => `<li role="none"><button class="kx-menu-item" type="button" role="menuitemradio" aria-checked="${String(v) === String(now)}" data-set="${key}" data-value="${esc(String(v))}">${shown}</button></li>`).join("")}</ul></div>`);
  const date = (key, name, n, note) => row(key, name, `<button class="kx-btn" data-intent="ghost" type="button" data-f="${key}" data-date="${key}" aria-haspopup="dialog" aria-label="${name}: ${n ? fmt(n, { month: "long", day: "numeric" }) : "none"}${note ? `, ${note}` : ""}">${n ? `${fmt(n)}${note ? ` <small>${note}</small>` : ""}` : `<span class="none">None</span>`}</button>${key === "start" && n ? `<button class="kx-btn" data-intent="ghost" data-icon type="button" data-clear="start" title="Remove the start date" aria-label="Remove the start date">${REMOVE}</button>` : ""}<input type="date" class="sr" tabindex="-1" aria-hidden="true" value="${n ? iso(n) : ""}" min="${iso(FIRST)}" max="${iso(LAST)}">`);
  function drawProps(t) {
    const up = byKey(t.parent), late = isLate(t) ? `${TODAY - t.due} ${TODAY - t.due === 1 ? "day" : "days"} late` : t.due === TODAY && !isDone(t) ? "Today" : fmt(t.due, { weekday: "short" });
    props.innerHTML = pick("status", "Status", t.status, STATUS.map(([n, k]) => [k, n, statusIcon(k) + n]), statusIcon(t.status) + statusName(t.status))
      + pick("prio", "Priority", t.prio, PRIO.map(([n, k]) => [k, n, prioMark(k)]), prioMark(t.prio))
      + pick("who", "Assigned to", t.who, Object.entries(people).map(([id, [n]]) => [id, `${n}${id === ME ? " (you)" : ""}`, member(id)]), `${pic(t.who)}${esc(people[t.who][0])}`)
      + pick("dept", "Department", t.dept, DEPTS.map(d => [d, d, badge(d)]), badge(t.dept))
      + row("by", "Reporter", `<span class="fixed">${link(t.by, `${pic(t.by)}<span>${esc(people[t.by][0])}</span>`)}</span>`)
      + date("start", "Start date", t.start) + date("due", "Due date", t.due, late)
      + pick("est", "Estimate", t.est, [0, ...EST].map(n => [n, points(n)]), t.est ? points(t.est) : `<span class="none">None</span>`)
      + row("labels", "Labels", `<button class="kx-btn" data-intent="ghost" type="button" data-f="labels" aria-haspopup="dialog" aria-expanded="false" aria-label="Labels: ${t.labels.join(", ") || "none"}">${t.labels.length ? t.labels.map(l => `<span class="label">${esc(l)}</span>`).join("") : `<span class="none">None</span>`}</button><div class="labels" popover="auto" role="dialog" aria-label="Labels">${LABELS.map(l => `<label class="kx-check"><input type="checkbox" class="kx-check-input" data-label="${esc(l)}"${t.labels.includes(l) ? " checked" : ""}><span class="kx-check-box" aria-hidden="true"></span><span class="kx-check-label">${esc(l)}</span></label>`).join("")}</div>`)
      + pick("project", "Project", t.project, PROJECTS.map(p => [p.name, p.name]), esc(t.project))
      + row("parent", "Part of", `<button class="kx-btn" data-intent="ghost" type="button" data-f="parent" aria-haspopup="dialog" aria-label="Part of: ${up ? esc(`${up.key}, ${up.title}`) : "no other task"}. Change">${up ? up.key : `<span class="none">None</span>`}</button>${up ? `<button class="kx-btn" data-intent="ghost" data-icon type="button" data-clear="parent" title="Take it out" aria-label="Take it out of ${up.key}">${REMOVE}</button>` : ""}`);
    props.querySelector('[data-prop="due"]').toggleAttribute("data-late", isLate(t)); initMenus(props);
    const head = $(".task-up"); head.hidden = !up; head.innerHTML = up ? `Part of ${keyLink(up)} ${esc(up.title)}` : "";
  }
  props.addEventListener("kx-menu-select", e => { const { set: key, value } = e.detail.item.dataset; set({ [key]: key === "est" ? +value : value }); });
  props.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; const { date, clear, f } = b.dataset;
    if (date) b.parentElement.querySelector("input").showPicker(); else if (clear) set({ [clear]: clear === "start" ? 0 : "" }, undefined, clear);
    else if (f === "labels") { const box = props.querySelector(".labels"); if (!pressed) { box.showPopover(); place(box, b.getBoundingClientRect()); box.querySelector("input").focus(); } pressed = false; }
    else if (f === "parent") chooseTask("Make it a part of", tasks.filter(o => canHold(o, get()) && o.key !== get().parent), o => set({ parent: o.key }), () => props.querySelector('[data-f="parent"]'));
  });
  let pressed = false; // the press that closes the labels on their own button does not open them again
  props.addEventListener("pointerdown", e => { pressed = !!e.target.closest('[data-f="labels"]') && props.querySelector(".labels").matches(":popover-open"); }, true);
  props.addEventListener("toggle", e => { if (!e.target.matches(".labels")) return; const b = props.querySelector('[data-f="labels"]'); b.setAttribute("aria-expanded", String(e.newState === "open")); if (e.newState === "closed" && marked) { const now = marked; marked = null; set({ labels: now }); } }, true);
  let marked = null; // the labels are set together, once their list closes
  props.addEventListener("change", e => {
    const t = get(), { label } = e.target.dataset; if (label) { marked = LABELS.filter(l => props.querySelector(`[data-label="${CSS.escape(l)}"]`).checked); return; }
    if (e.target.type !== "date") return; const key = e.target.closest("[data-prop]").dataset.prop, n = e.target.value ? day(e.target.value) : 0, next = { start: t.start, due: t.due, [key]: n };
    const says = !n && key === "due" ? "A task needs a due date." : n && (n < FIRST || n > LAST) ? `Choose a day between ${fmt(FIRST)} and ${fmt(LAST)}.` : next.start && next.start > next.due ? "The start can’t be after the due date." : "";
    $("#e-dates").hidden = !says; $("#e-dates").textContent = says; if (says) e.target.value = t[key] ? iso(t[key]) : ""; else set({ [key]: n });
  });

  /* The title: it is a text field that looks like a heading. */
  title.addEventListener("input", () => { title.value = title.value.replace(/\n/g, " "); grow(title); $("#e-title").hidden = !!title.value.trim(); });
  title.addEventListener("keydown", e => { if (e.isComposing) return; if (e.key === "Enter") { e.preventDefault(); title.blur(); } else if (e.key === "Escape") { if (title.value !== get().title) e.preventDefault(); title.value = get().title; title.blur(); } });
  function named() { const said = clean(title.value, 80), t = get(); $("#e-title").hidden = true; if (!said || said === t.title) { if (!said) tell("A task needs a title. The old one is back."); title.value = t.title; grow(title); return; } set({ title: said }); }
  title.addEventListener("blur", () => settle(named));
  /* A click that takes the focus out of a field first counts as a click: what was typed is only kept after it, as that may redraw what was clicked. commit() is sooner, if the click leads to another task. */
  let held = false, waiting = null; const settle = run => { if (held) waiting = run; else run(); }, settled = () => { const run = waiting; waiting = null; run?.(); };
  addEventListener("pointerdown", () => held = true, true); for (const e of ["pointerup", "pointercancel"]) addEventListener(e, () => { held = false; setTimeout(settled); }, true);

  /* The description: read, until it is clicked. */
  const desc = part("desc"), key = () => `d${get().id}`;
  function drawDesc(t) {
    const box = desc.querySelector(".desc"), edit = key() in drafts; desc.querySelector("[data-f]").hidden = edit || !t.desc.length;
    if (edit) { if (!box.querySelector(".write")) box.replaceChildren(field(key())); return; }
    const said = document.createElement("div"); said.className = "body"; said.append(write(t.desc, true));
    if (t.desc.length) box.replaceChildren(said); else box.innerHTML = `<button class="kx-btn bare-add" data-intent="ghost" type="button" data-f="desc-new">Add a description…</button>`;
  }
  const write_ = () => { drafts[key()] = structuredClone(get().desc); drawn.delete("desc"); draw(); field(key()).edit(); };
  desc.addEventListener("click", e => { if (e.target.closest("[data-f]")) write_(); else if (e.target.closest(".body") && !e.target.closest("a") && getSelection().isCollapsed) write_(); });
  /* What was typed is kept as it is typed. Undo takes back all of it at once. */
  let first = null, later = 0, text = null; // what the first change of this writing takes back; and what is not kept yet
  const typed = body => { clearTimeout(later); later = setTimeout(flush, 500); text = body; };
  function flush() {
    clearTimeout(later); const body = text, t = get(); text = null; if (!body || JSON.stringify(body) === JSON.stringify(t.desc)) return;
    const what = change(t, { desc: body }); if (first?.task === t.id) first.logs = what.logs; else first = what;
  }
  function written() { flush(); delete drafts[key()]; const what = first; first = null; drawn.delete("desc"); draw(); (desc.querySelector('[data-f="desc"]:not([hidden])') || desc.querySelector("[data-f]"))?.focus({ preventScroll: true }); if (what) also(`Changed the description of “${get().title}”`, () => what); }

  /* Lists: sub-tasks, checklist, connected tasks, links, files. */
  const x = (what, label) => `<button class="kx-btn" data-intent="ghost" data-icon type="button" data-f="x-${what}" data-x="${what}" title="${label.split(":")[0]}" aria-label="${esc(label)}">${REMOVE}</button>`;
  const check = (what, on, label) => `<label class="kx-check"><input type="checkbox" class="kx-check-input" data-f="c-${what}" data-tick="${what}" aria-label="${esc(label)}"${on ? " checked" : ""}><span class="kx-check-box" aria-hidden="true"></span></label>`;
  const taskRow = (t, before, what, label) => `<li data-key="${what}"${isDone(t) ? " data-done" : ""}>${before}<div><p>${keyLink(t, esc(t.title), `data-f="o-${what}"`)}</p><small><span>${t.key}</span><span class="st-said">${statusIcon(t.status)}${statusName(t.status)}</span><span>${fmt(t.due)}</span></small></div>${link(t.who, pic(t.who), `aria-label="${esc(people[t.who][0])}"`)}${x(what, label)}</li>`;
  const progress = (k, done, all) => { const s = part(k), n = all ? Math.round(done / all * 100) : 0, bar = s.querySelector(".kx-progress-track"); s.querySelector(".part-count").textContent = all ? `${done} of ${all}` : ""; s.querySelector(".kx-progress").hidden = !all; bar.style.setProperty("--kx-progress-value", n); bar.setAttribute("aria-valuenow", n); };
  const list = (k, html) => { part(k).querySelector(".part-list").innerHTML = html ? `<ul>${html}</ul>` : ""; };
  const small = (k, label, more = "") => `<form class="new" data-new="${k}" novalidate><input class="kx-input" name="text" maxlength="${k === "links" ? 2000 : k === "subs" ? 80 : 200}" placeholder="${label}" aria-label="${label}" autocomplete="off" enterkeyhint="done">${more}<button class="kx-btn" data-intent="ghost" type="button" data-shut="${k}">Close</button></form>`;
  const NEW = { subs: () => small("subs", "New sub-task, then Enter", `<button class="kx-btn" data-intent="secondary" type="button" data-existing>Choose existing</button>`), steps: () => small("steps", "New item, then Enter"), links: () => small("links", "https://…", `<input class="kx-input" name="name" maxlength="120" placeholder="Name (optional)" aria-label="Name of the link" autocomplete="off"><button class="kx-btn" data-intent="primary" type="submit">Add</button>`) };
  const heldAs = (k, name = "text") => `n${get().id}.${k}.${name}`;
  function drawNew(k) {
    const box = part(k).querySelector(".part-new"), on = adding.has(k); if (!NEW[k] || on === !!box.firstChild) return; box.innerHTML = on ? NEW[k]() : "";
    for (const i of box.querySelectorAll("input")) i.value = drafts[heldAs(k, i.name)] || "";
  }
  function drawLists(t) {
    const subs = partsOf(t), of = o => [o.key, o.title, o.status, o.due, o.who, people[o.who][0]];
    again("subs", subs.map(of), () => { list("subs", subs.map(o => taskRow(o, check(`subs-${o.key}`, isDone(o), `Completed: ${o.title}`), `subs-${o.key}`, `Take it out: ${o.title}`)).join("")); progress("subs", subs.filter(isDone).length, subs.length); });
    again("steps", t.steps, () => { list("steps", t.steps.map(s => `<li data-key="steps-${s.id}"${s.done ? " data-done" : ""}>${check(`steps-${s.id}`, s.done, `Done: ${s.t}`)}<textarea class="bare" rows="1" maxlength="200" data-f="t-steps-${s.id}" data-step="${s.id}" aria-label="Checklist item" enterkeyhint="done">${esc(s.t)}</textarea>${x(`steps-${s.id}`, `Remove: ${s.t}`)}</li>`).join("")); progress("steps", t.steps.filter(s => s.done).length, t.steps.length); part("steps").hidden = false; for (const n of part("steps").querySelectorAll("textarea")) grow(n); });
    const near = [["blocked", "Waits for", waitsFor(t)], ["holds", "Is needed by", holdsUp(t)], ["near", "Related", nearTo(t)]].filter(([, , l]) => l.length);
    again("near", near.map(([k, , l]) => [k, l.map(of)]), () => { part("near").querySelector(".part-list").innerHTML = near.map(([k, name, l]) => `<h4>${name}</h4><ul aria-label="${name}">${l.map(o => taskRow(o, "", `${k}-${o.key}`, `Disconnect: ${o.title}`)).join("")}</ul>`).join(""); });
    const asks = asksOf(t); again("asks", asks, () => list("asks", asks.map(r => `<li data-key="asks-${r.id}"><div><p><a href="requests.html#${keyOf(r)}">${esc(r.title)}</a></p><small><span>${esc(r.from)} to ${esc(r.to)}</span><span>${stateName(r.status)}</span></small></div></li>`).join("")));
    again("links", t.links, () => list("links", t.links.map(l => `<li data-key="links-${l.id}">${LINK}<div><p><a target="_blank" rel="noopener noreferrer" data-f="o-links-${l.id}" href="${esc(isLink(l.url) ? l.url : "#")}">${esc(l.name)}</a></p><small>${esc(new URL(l.url).host.replace(/^www\./, ""))}</small></div>${x(`links-${l.id}`, `Remove: ${l.name}`)}</li>`).join("")));
    again("files", t.files, () => part("files").querySelector(".part-list").replaceChildren(...t.files.length ? [attachments(t.files, { remove: f => set({ files: get().files.filter(o => o.file !== f.file) }) })] : []));
    for (const [k, n] of [["subs", subs.length], ["steps", t.steps.length], ["near", near.length], ["asks", asks.length], ["links", t.links.length], ["files", t.files.length]]) { part(k).hidden = !n && !adding.has(k); drawNew(k); }
  }
  const back = f => sheet.querySelector(`[data-f="${f}"]`), next = k => back(k === "near" ? "near" : "") || $(`[data-add-part="${k}"]`);
  sheet.addEventListener("click", e => {
    const b = e.target.closest("[data-x], [data-add-part], [data-shut], [data-existing]"); if (!b) return; const t = get(), { x: what, addPart: k, shut } = b.dataset;
    if (k === "files") { chooser.click(); return; } if (k) { adding.add(k); draw(); part(k).querySelector(".part-new input").focus(); return; }
    if (shut) { adding.delete(shut); for (const n of ["text", "name"]) delete drafts[heldAs(shut, n)]; wrong.hidden = true; draw(); $(`[data-add-part="${shut}"]`).focus(); return; }
    if ("existing" in b.dataset) { chooseTask("Add as a sub-task", tasks.filter(o => canHold(t, o)), o => also(`${o.key} is now a part of ${t.key}`, () => change(o, { parent: t.key })), () => part("subs").querySelector("input[name]")); return; }
    const [, list, id] = what.match(/^(\w+)-(.+)$/), li = b.closest("li"), near = (li.nextElementSibling || li.previousElementSibling)?.querySelector("[data-x]").dataset.f, o = byKey(id), says = `${id} is no longer connected with ${t.key}`;
    if (list === "steps" || list === "links") set({ [list]: t[list].filter(s => s.id !== +id) });
    else if (list === "subs") also(`Took ${id} out of ${t.key}`, () => change(o, { parent: "" })); else if (list === "blocked") set({ blocked: t.blocked.filter(k => k !== id) }, says);
    else if (list === "holds") also(says, () => change(o, { blocked: o.blocked.filter(k => k !== t.key) })); else if (t.near.includes(id)) set({ near: t.near.filter(k => k !== id) }, says); else also(says, () => change(o, { near: o.near.filter(k => k !== t.key) }));
    (near && back(near) || next(list)).focus();
  });
  sheet.addEventListener("kx-menu-select", e => {
    const k = e.detail.item.dataset.near, t = get(); if (!k) return; const names = { blocked: "What does it wait for?", holds: "What needs it?", near: "What is it related to?" }, taken = { blocked: waitsFor, holds: holdsUp, near: nearTo }[k](t);
    chooseTask(names[k], tasks.filter(o => o !== t && !taken.includes(o)), o => { if (k === "holds") also(`${o.key} now waits for ${t.key}`, () => change(o, { blocked: [...o.blocked, t.key] })); else set({ [k]: [...t[k], o.key] }, k === "near" ? `${t.key} is now related to ${o.key}` : `${t.key} now waits for ${o.key}`); }, () => back("near"));
  });
  sheet.addEventListener("change", e => {
    const what = e.target.dataset.tick, t = get(); if (!what) return; const [, list, id] = what.match(/^(\w+)-(.+)$/), on = e.target.checked;
    if (list === "steps") set({ steps: t.steps.map(s => s.id === +id ? { ...s, done: on } : s) }, `${on ? "Ticked" : "Unticked"} “${t.steps.find(s => s.id === +id).t}”`); else { const o = byKey(id); also(`${on ? "Completed" : "Reopened"} “${o.title}”`, () => change(o, { status: on ? "done" : o.was || "progress" })); }
  });
  sheet.addEventListener("input", e => { const f = e.target.closest(".new"); if (f) { const k = heldAs(f.dataset.new, e.target.name); if (e.target.value) drafts[k] = e.target.value; else delete drafts[k]; } else if (e.target.dataset?.step) { e.target.value = e.target.value.replace(/\n/g, " "); grow(e.target); } });
  sheet.addEventListener("keydown", e => {
    if (e.isComposing) return; const f = e.target.closest?.(".new"), step = e.target.dataset?.step;
    if (f && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); f.querySelector("[data-shut]").click(); }
    else if (f && e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); add(f); }
    else if (step && e.key === "Enter") { e.preventDefault(); e.target.blur(); } else if (step && e.key === "Escape") { const old = get().steps.find(s => s.id === +step).t; if (e.target.value !== old) e.preventDefault(); e.target.value = old; e.target.blur(); }
  });
  sheet.addEventListener("submit", e => { const f = e.target.closest(".new"); if (f) { e.preventDefault(); add(f); } });
  sheet.addEventListener("focusout", e => { const { step } = e.target.dataset || {}; if (step) settle(() => renamed(e.target, +step)); });
  function renamed(n, id) { const t = get(), s = t.steps.find(s => s.id === id), said = clean(n.value, 200); if (!s) return; if (!said || said === s.t) { n.value = s.t; grow(n); return; } set({ steps: t.steps.map(o => o === s ? { ...o, t: said } : o) }, `Changed a checklist item to “${said}”`); }
  function add(f) {
    const k = f.dataset.new, t = get(), said = clean(f.elements.text.value, k === "links" ? 2000 : k === "subs" ? 80 : 200), problem = text => { wrong.textContent = text; wrong.hidden = !text; }; problem(""); if (!said) { f.elements.text.focus(); return; }
    const id = Math.max(0, ...(t[k] || []).map(s => s.id)) + 1;
    if (k === "links") {
      const url = /^[a-z][a-z0-9+.-]*:/i.test(said) && !/^[^/]+:\d/.test(said) ? said : `https://${said}`; if (!isLink(url) || /\s/.test(said) || !new URL(url).hostname.includes(".")) { problem("That is not a web address. It starts with https:// or http://."); f.elements.text.focus(); return; }
      const at = new URL(url); set({ links: [...t.links, { id, url: at.href, name: clean(f.elements.name.value, 120) || clean(`${at.host.replace(/^www\./, "")}${at.pathname === "/" ? "" : at.pathname}`, 120) }] }, "Link added");
    } else if (k === "steps") set({ steps: [...t.steps, { id, t: said, done: false }] }, `Added “${said}” to the checklist`);
    else also(`Sub-task “${said}” created`, () => addTask(said, t.project, Math.max(TODAY, t.due), "todo", { parent: t.key })[1]);
    for (const i of f.querySelectorAll("input")) { i.value = ""; delete drafts[heldAs(k, i.name)]; } f.elements.text.focus();
  }
  /* Files, chosen or dropped on their list. */
  const files = part("files"); chooser.addEventListener("change", () => { files.attach([...chooser.files]); chooser.value = ""; });
  files.attach = async chosen => {
    const t = get(), took = [], bad = []; files.hidden = false; files.setAttribute("aria-busy", "true"); tell(chosen.length === 1 ? "Attaching the file…" : "Attaching the files…");
    for (const f of [...chosen].slice(0, Math.max(0, 20 - t.files.length))) try { const [entry, lasts] = await store(f); took.push(entry); if (!lasts) bad.push("This browser does not let the demo keep files, so they are gone when you leave this page."); } catch (e) { bad.push(e.message); }
    if (chosen.length + t.files.length > 20) bad.push("A task holds up to 20 files. The rest was left out."); files.removeAttribute("aria-busy"); wrong.textContent = [...new Set(bad)].join(" "); wrong.hidden = !bad.length;
    if (get() !== t) { if (took.length) change(t, { files: [...t.files, ...took] }); return; } if (took.length) set({ files: [...t.files, ...took] }, took.length === 1 ? `Attached “${took[0].name}”` : `Attached ${took.length} files`); else draw();
  };

  /* Draws what changed. What stays glides to its place, what is new comes in. */
  function draw(first) {
    const t = get(), at = () => new Map([...sheet.querySelectorAll(".task-rest > section, .task-rest .part [data-key]")].filter(n => n.getClientRects().length).map(n => [n.dataset.key || n.dataset.part || n.className, n])), had = sheet.contains(document.activeElement) && document.activeElement.dataset.f, was = !first && !still() && new Map([...at()].map(([k, n]) => [k, n.getBoundingClientRect().top]));
    if (first) { drawn.clear(); wrong.hidden = true; $("#e-dates").hidden = true; adding = new Set(Object.keys(NEW).filter(k => ["text", "name"].some(n => heldAs(k, n) in drafts))); for (const b of sheet.querySelectorAll(".part-new")) b.textContent = ""; }
    if (document.activeElement !== title || first) { title.value = t.title; grow(title); }
    if (!marked) again("props", [t.key, t.status, t.prio, t.who, t.dept, t.start, t.due, t.est, t.labels, t.project, t.parent && [t.parent, byKey(t.parent).title], people, team[ME].depts], () => drawProps(t)); again("desc", [t.key, key() in drafts, t.desc, tasks.length], () => drawDesc(t)); drawLists(t);
    if (had && document.activeElement?.dataset.f !== had) back(had)?.focus({ preventScroll: true });
    if (was) { let fresh = 0; for (const [k, n] of at()) { const y = n.getBoundingClientRect().top, old = was.get(k); if (old === undefined) n.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: Math.min(240, 40 * fresh++), easing: "cubic-bezier(.2,0,0,1)", fill: "backwards" }); else if (!n.dataset.key && Math.abs(old - y) > 1) n.animate([{ transform: `translateY(${old - y}px)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.4,0,.1,1)" }); } }
  }
  /* Before the task is left: what is still in a field is taken as entered. */
  function commit() { settled(); if (document.activeElement === title) named(); const { step } = document.activeElement?.dataset || {}; if (step && sheet.contains(document.activeElement)) renamed(document.activeElement, +step); if (marked) { const now = marked; marked = null; set({ labels: now }); } flush(); }
  sheet.addEventListener("click", e => { const a = e.target.closest("a[data-task]"); if (a) show(byKey(a.dataset.task), e); });
  let wide = 0; new ResizeObserver(([{ contentRect: { width } }]) => { if (width && width !== wide) { wide = width; for (const n of [title, ...part("steps").querySelectorAll("textarea")]) grow(n); } }).observe($(".task"));
  return { draw, commit, typed, written };
}
