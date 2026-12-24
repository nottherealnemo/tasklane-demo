/**
 * Kinetic — Editable Table.
 * A table people make their own: type in any cell, and add, rename, move and delete rows and columns.
 *
 *   const table = createEditableTable(el, {
 *     label: "Visits",
 *     columns: [{ id: "client", name: "Client", type: "text", size: "md" }, { id: "hours", name: "Hours", type: "number" }],
 *     rows: [{ id: "r1", cells: { client: "Harlow Retail", hours: "3" } }],
 *     lead: { label: "Status", render: (row) => aNode }      // optional read-only first column
 *   });
 *   el.addEventListener("kx-editable-table-change", (e) => save(e.detail.data));
 *
 * type: "text" (grows with what is typed, new lines with Shift+Enter), "number" or "date" (YYYY-MM-DD). Every value is kept
 * as the text that was typed: changing a type never changes or drops a value, and checking it is up to you.
 * size: "sm", "md" or "lg", how wide a column starts.
 *
 * kx-editable-table-change   detail { kind, data, before }. kind: "cell", "row-add", "row-move", "row-delete", "column-add",
 *                            "column-rename", "column-type", "column-move", "column-delete". before: the data as it was, for undo.
 * kx-editable-table-select   detail { ids }
 *
 * Returns { el, data, set(data), refresh(), selected, select(ids), focusRow(id) }. set() draws other data, keeping the focus where it can.
 * Texts are only ever put in fields and text nodes, never read as HTML.
 */
import { initMenus } from "../dropdown-menu/dropdown-menu.js";

const DOTS = '<svg data-lucide="ellipsis" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>';
const DOWN = '<svg data-lucide="chevron-down" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>';
const PLUS = '<svg data-lucide="plus" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14"/><path d="M12 5v14"/></svg>';
const TYPES = { text: "Text", number: "Number", date: "Date" }, DAY = /^\d{4}-\d{2}-\d{2}$/;
let count = 0;
const newId = (kind) => `${kind}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const make = (tag, className, html = "") => { const n = document.createElement(tag); n.className = className; n.innerHTML = html; return n; }; // html: only markup of this file
const item = (act, label, more = "") => `<li role="none"><button type="button" class="kx-menu-item" role="menuitem" data-act="${act}" ${more}>${label}</button></li>`, LINE = '<li class="kx-menu-separator" role="separator"></li>';

export function createEditableTable(el, { label, columns = [], rows = [], lead, maxRows = 200, maxColumns = 12, maxLength = 2000 }) {
  const uid = `kx-editable-table-${++count}`, still = () => document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches;
  let data = { columns: structuredClone(columns), rows: structuredClone(rows) }, chosen = new Set(), renaming = "";
  const heads = new Map(), lines = new Map(); // drawn once per column and row, so the focus and open menus survive a redraw

  el.classList.add("kx-editable-table");
  const scroll = make("div", "kx-editable-table-scroll"), table = make("table", "kx-editable-table-grid", "<thead><tr></tr></thead><tbody></tbody>"), foot = make("div", "kx-editable-table-foot", `<button type="button" class="kx-btn" data-intent="ghost">${PLUS}Add row</button>`), status = make("p", "kx-editable-table-sr");
  table.setAttribute("aria-label", label); status.setAttribute("role", "status"); scroll.append(table); el.replaceChildren(scroll, foot, status);
  const headRow = table.tHead.rows[0], body = table.tBodies[0], addRow = foot.firstElementChild;
  const corner = make("th", "kx-editable-table-tools", `<label class="kx-check"><input type="checkbox" class="kx-check-input" aria-label="Select all rows"><span class="kx-check-box" aria-hidden="true"></span></label>`), all = corner.querySelector("input"); corner.scope = "col";
  const leadHead = make("th", "kx-editable-table-lead"); leadHead.scope = "col"; if (lead) leadHead.textContent = lead.label;
  const more = make("th", "kx-editable-table-more", `<button type="button" class="kx-btn" data-intent="ghost" aria-label="Add column" title="Add column">${PLUS}</button>`); more.scope = "col";

  const say = (text) => { status.textContent = ""; requestAnimationFrame(() => { status.textContent = text; }); };
  const copy = () => structuredClone(data), at = (id) => data.rows.findIndex((r) => r.id === id), colAt = (id) => data.columns.findIndex((c) => c.id === id);
  const tell = (kind, before) => el.dispatchEvent(new CustomEvent("kx-editable-table-change", { bubbles: true, detail: { kind, data: copy(), before } }));
  const tellChosen = () => el.dispatchEvent(new CustomEvent("kx-editable-table-select", { bubbles: true, detail: { ids: api.selected } }));

  function menu(id, trigger, items) {
    const m = make("div", "kx-menu", `<ul class="kx-menu-list" id="${id}" role="menu" hidden>${items}</ul>`); m.dataset.kxMenu = "";
    trigger.type = "button"; trigger.classList.add("kx-btn", "kx-menu-trigger"); trigger.dataset.intent = "ghost"; trigger.setAttribute("aria-haspopup", "menu"); trigger.setAttribute("aria-expanded", "false"); trigger.setAttribute("aria-controls", id);
    m.prepend(trigger); return m;
  }
  const off = (n, yes) => (yes ? n.setAttribute("aria-disabled", "true") : n.removeAttribute("aria-disabled"));

  function head(c, i) {
    let th = heads.get(c.id);
    if (!th) {
      th = make("th", "kx-editable-table-head"); th.scope = "col"; th.dataset.column = c.id;
      th.append(menu(`${uid}-c${++count}`, make("button", "", `<span></span>${DOWN}`), item("rename", "Rename") + item("left", "Move left") + item("right", "Move right") + item("insert", "Add column after") + LINE
        + Object.entries(TYPES).map(([k, n]) => `<li role="none"><button type="button" class="kx-menu-item" role="menuitemradio" data-type="${k}">${n}</button></li>`).join("") + LINE + item("remove", "Delete column")));
      initMenus(th); heads.set(c.id, th);
    }
    const m = th.querySelector(".kx-menu"), pick = (s) => th.querySelector(s); th.dataset.size = c.size || (c.type === "text" ? "md" : "sm");
    pick(".kx-menu-trigger span").textContent = c.name; pick(".kx-menu-list").setAttribute("aria-label", `Column ${c.name}`); pick(".kx-menu-trigger").setAttribute("aria-label", `${c.name}, column options`);
    for (const r of th.querySelectorAll("[data-type]")) r.setAttribute("aria-checked", String(r.dataset.type === c.type));
    off(pick("[data-act=left]"), i === 0); off(pick("[data-act=right]"), i === data.columns.length - 1); off(pick("[data-act=remove]"), data.columns.length === 1); off(pick("[data-act=insert]"), data.columns.length >= maxColumns);
    let field = pick("input"); if (renaming !== c.id) { field?.remove(); m.hidden = false; }
    else if (!field) { m.hidden = true; field = make("input", "kx-editable-table-name"); field.maxLength = 60; field.value = c.name; field.setAttribute("aria-label", "Column name"); th.append(field); }
    return th;
  }
  function cell(row, c, y) {
    const tr = lines.get(row.id), value = row.cells[c.id] ?? "", kind = c.type === "date" && (!value || DAY.test(value)) ? "date" : "text"; // a value that is no date stays as it was typed
    let td = tr.cellsBy.get(c.id);
    if (td?.kind !== kind) {
      const field = document.createElement(kind === "date" ? "input" : "textarea"), old = td; td = make("td", ""); td.kind = kind; td.dataset.column = c.id;
      if (kind === "date") field.type = "date"; else { field.rows = 1; field.maxLength = maxLength; } field.enterKeyHint = "next"; field.className = "kx-editable-table-field"; td.append(field); old?.remove(); tr.cellsBy.set(c.id, td);
    }
    const field = td.firstElementChild; if (field.value !== value) field.value = value; if (kind === "text") field.inputMode = c.type === "number" ? "decimal" : ""; td.dataset.type = c.type;
    field.setAttribute("aria-label", `${c.name}, row ${y + 1}`); return td;
  }
  function line(row, y) {
    let tr = lines.get(row.id);
    if (!tr) {
      tr = make("tr", ""); tr.dataset.row = row.id; tr.cellsBy = new Map(); lines.set(row.id, tr);
      const tools = make("th", "kx-editable-table-tools", `<div><label class="kx-check"><input type="checkbox" class="kx-check-input"><span class="kx-check-box" aria-hidden="true"></span></label></div>`), handle = make("button", "kx-editable-table-handle", DOTS); tools.scope = "row"; handle.title = "Row options, or drag to move";
      tools.firstElementChild.append(menu(`${uid}-r${++count}`, handle, item("up", "Move up") + item("down", "Move down") + item("add", "Add row below") + item("copy", "Duplicate") + LINE + item("remove", "Delete row"))); initMenus(tools); tr.append(tools);
      if (lead) tr.append(make("td", "kx-editable-table-lead"));
    }
    const pick = (s) => tr.querySelector(s); pick(".kx-check-input").checked = chosen.has(row.id); pick(".kx-check-input").setAttribute("aria-label", `Select row ${y + 1}`); tr.toggleAttribute("data-selected", chosen.has(row.id));
    pick(".kx-editable-table-handle").setAttribute("aria-label", `Row ${y + 1} options`); pick(".kx-menu-list").setAttribute("aria-label", `Row ${y + 1}`);
    off(pick("[data-act=up]"), y === 0); off(pick("[data-act=down]"), y === data.rows.length - 1); for (const a of ["add", "copy"]) off(pick(`[data-act=${a}]`), data.rows.length >= maxRows);
    const want = data.columns.map((c) => cell(row, c, y)), have = [...tr.cells].slice(lead ? 2 : 1, -1);
    if (!tr.end) { tr.end = make("td", "kx-editable-table-more"); tr.append(tr.end); }
    if (want.length !== have.length || want.some((n, i) => n !== have[i])) { for (const n of have) if (!want.includes(n)) n.remove(); for (const n of want) tr.end.before(n); }
    for (const id of tr.cellsBy.keys()) if (colAt(id) < 0) tr.cellsBy.delete(id);
    if (lead) tr.cells[1].replaceChildren(...[lead.render(structuredClone(row))].filter(Boolean)); return tr;
  }
  function draw() {
    const had = el.contains(document.activeElement) ? document.activeElement : null, spot = had?.matches("textarea") ? [had.selectionStart, had.selectionEnd] : null;
    for (const list of el.querySelectorAll("[popover]")) if (list.hidden) list.removeAttribute("popover"); // moving a row would close its menu's popover
    headRow.replaceChildren(corner, ...lead ? [leadHead] : [], ...data.columns.map(head), more);
    const want = data.rows.map(line); if (want.length !== body.rows.length || want.some((n, i) => n !== body.rows[i])) body.replaceChildren(...want);
    for (const id of [...lines.keys()]) if (at(id) < 0) lines.delete(id); for (const id of [...heads.keys()]) if (colAt(id) < 0) heads.delete(id);
    all.checked = data.rows.length > 0 && chosen.size === data.rows.length; all.indeterminate = chosen.size > 0 && !all.checked; all.disabled = !data.rows.length;
    addRow.disabled = data.rows.length >= maxRows; more.firstElementChild.disabled = data.columns.length >= maxColumns; grow();
    if (had?.isConnected && had !== document.activeElement) { had.focus({ preventScroll: true }); if (spot) had.setSelectionRange(...spot); }
  }
  const grows = typeof CSS !== "undefined" && CSS.supports("field-sizing", "content");
  function grow(fields = body.querySelectorAll("textarea")) { if (!grows) for (const f of fields) { f.style.height = "auto"; f.style.height = `${f.scrollHeight}px`; } }

  /* What stays glides to its new place, what is new fades in. */
  function glide(change) {
    if (still()) { change(); return; }
    const place = () => new Map([...[...body.rows].map((r) => [r, r.getBoundingClientRect().top]), ...[...headRow.cells].filter((n) => n.dataset.column).map((h) => [h, h.getBoundingClientRect().left])]), was = place(); change();
    for (const [n, now] of place()) {
      const old = was.get(n), row = n.dataset.row, moved = old === undefined ? [{ opacity: 0 }, { opacity: 1 }] : Math.abs(old - now) > 1 ? [{ transform: row ? `translateY(${old - now}px)` : `translateX(${old - now}px)` }, { transform: "none" }] : null; if (!moved) continue;
      for (const part of row ? [n] : [n, ...body.querySelectorAll(`td[data-column="${CSS.escape(n.dataset.column)}"]`)]) part.animate(moved, { duration: 240, easing: "cubic-bezier(.2,0,0,1)" });
    }
  }
  function change(kind, act) { const before = copy(); glide(() => { act(); draw(); }); tell(kind, before); }

  const handleOf = (id) => lines.get(id)?.querySelector(".kx-editable-table-handle"), triggerOf = (id) => heads.get(id)?.querySelector(".kx-menu-trigger");
  const firstField = (id) => lines.get(id)?.querySelector(".kx-editable-table-field");
  function newRow(y, cells = {}) {
    if (data.rows.length >= maxRows) { say(`A table has room for ${maxRows} rows.`); return; }
    const row = { id: newId("r"), cells }; change("row-add", () => data.rows.splice(y, 0, row)); firstField(row.id).focus(); say(`Row ${y + 1} added`);
  }
  function moveRow(id, by, back) { const y = at(id), to = y + by; if (to < 0 || to >= data.rows.length) return; change("row-move", () => data.rows.splice(to, 0, ...data.rows.splice(y, 1))); back?.focus({ preventScroll: true }); lines.get(id).scrollIntoView({ block: "nearest", inline: "nearest" }); say(`Moved to row ${to + 1}`); }
  function dropRow(id) { const y = at(id); change("row-delete", () => { data.rows.splice(y, 1); chosen.delete(id); }); tellChosen(); (handleOf((data.rows[y] || data.rows[y - 1])?.id) || addRow).focus(); say(`Row ${y + 1} deleted`); }
  function newColumn(x) {
    if (data.columns.length >= maxColumns) return; const c = { id: newId("c"), name: unique("New column"), type: "text" };
    change("column-add", () => { data.columns.splice(x, 0, c); renaming = c.id; }); const f = heads.get(c.id).querySelector("input"); f.focus(); f.select();
  }
  function moveColumn(id, by) { const x = colAt(id), to = x + by; if (to < 0 || to >= data.columns.length) return; change("column-move", () => data.columns.splice(to, 0, ...data.columns.splice(x, 1))); triggerOf(id).focus(); say(`Moved to column ${to + 1}`); }
  const unique = (name, but) => { const taken = new Set(data.columns.filter((c) => c.id !== but).map((c) => c.name.toLowerCase())); let n = 1, now = name; while (taken.has(now.toLowerCase())) now = `${name} ${++n}`; return now; };
  function rename(keep) {
    const id = renaming, field = heads.get(id)?.querySelector("input"); if (!field) return; const c = data.columns[colAt(id)], name = field.value.replace(/\s+/g, " ").trim(), held = field === document.activeElement; renaming = "";
    if (keep && name && name !== c.name) { const before = copy(); c.name = unique(name, id); draw(); tell("column-rename", before); } else draw(); if (held) triggerOf(id).focus();
  }

  addRow.addEventListener("click", () => newRow(data.rows.length));
  more.firstElementChild.addEventListener("click", () => newColumn(data.columns.length));
  el.addEventListener("kx-menu-select", (e) => {
    const { act, type } = e.detail.item.dataset, id = e.target.closest("tr").dataset.row, col = e.target.closest("[data-column]")?.dataset.column; if (!act && !type) return; e.stopPropagation();
    if (id) { const y = at(id); ({ up: () => moveRow(id, -1, handleOf(id)), down: () => moveRow(id, 1, handleOf(id)), add: () => newRow(y + 1), copy: () => newRow(y + 1, { ...data.rows[y].cells }), remove: () => dropRow(id) })[act](); return; }
    const x = colAt(col), c = data.columns[x];
    if (type) { if (type !== c.type) change("column-type", () => { c.type = type; }); triggerOf(col).focus(); return; }
    ({ rename() { renaming = col; draw(); const f = heads.get(col).querySelector("input"); f.focus(); f.select(); }, left: () => moveColumn(col, -1), right: () => moveColumn(col, 1), insert: () => newColumn(x + 1),
      remove() { change("column-delete", () => { data.columns.splice(x, 1); for (const r of data.rows) delete r.cells[col]; }); triggerOf((data.columns[x] || data.columns[x - 1]).id).focus(); say(`Column ${c.name} deleted`); } })[act]();
  });
  body.addEventListener("input", (e) => {
    const field = e.target.closest(".kx-editable-table-field"); if (!field) return; const before = copy(), row = data.rows[at(field.closest("tr").dataset.row)], id = field.parentElement.dataset.column;
    if (field.value) row.cells[id] = field.value; else delete row.cells[id]; if (field.matches("textarea")) grow([field]); tell("cell", before); api.refresh();
  });
  el.addEventListener("change", (e) => {
    if (!e.target.matches(".kx-editable-table-tools input")) return; const id = e.target.closest("tr").dataset.row;
    if (id) { if (e.target.checked) chosen.add(id); else chosen.delete(id); } else chosen = new Set(e.target.checked ? data.rows.map((r) => r.id) : []); draw(); tellChosen();
  });
  headRow.addEventListener("focusout", (e) => { if (e.target.matches(".kx-editable-table-name")) rename(true); });
  el.addEventListener("keydown", (e) => {
    if (e.isComposing || e.keyCode === 229 || e.defaultPrevented) return; const arrow = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }[e.key], up = /Up|Down/.test(e.key);
    if (e.target.matches(".kx-editable-table-name")) { if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); rename(e.key === "Enter"); } return; }
    const tr = e.target.closest("tr"), id = tr?.dataset.row, col = e.target.closest("[data-column]")?.dataset.column;
    if (e.altKey && arrow && !e.target.closest(".kx-menu-list")) { if (id && up) { e.preventDefault(); e.stopPropagation(); moveRow(id, arrow, e.target); } else if (!id && col && !up) { e.preventDefault(); e.stopPropagation(); moveColumn(col, arrow); } return; }
    if (e.key !== "Enter" || e.shiftKey || !e.target.matches(".kx-editable-table-field")) return;
    e.preventDefault(); const y = at(id), next = data.rows[y + 1]; if (next) lines.get(next.id).cellsBy.get(col).firstElementChild.focus(); else if (Object.keys(data.rows[y].cells).length) { newRow(y + 1); lines.get(data.rows[y + 1]?.id)?.cellsBy.get(col).firstElementChild.focus(); }
  }, true);

  /* Dragging a row by its button. A press that does not move is the menu's. */
  let drag = null;
  body.addEventListener("pointerdown", (e) => { const h = e.target.closest(".kx-editable-table-handle"); if (h && !e.button) drag = { id: h.closest("tr").dataset.row, y: e.clientY, on: false, h, pointer: e.pointerId }; });
  body.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pointer) return; if (!drag.on) { if (Math.abs(e.clientY - drag.y) < 6) return; drag.on = true; drag.h.setPointerCapture(e.pointerId); lines.get(drag.id).dataset.dragging = ""; }
    const tr = lines.get(drag.id), over = [...body.rows].find((r) => { const b = r.getBoundingClientRect(); return e.clientY >= b.top && e.clientY < b.bottom; }); if (!over || over === tr) return;
    const b = over.getBoundingClientRect(), low = e.clientY > b.top + b.height / 2, from = tr.rowIndex, to = over.rowIndex; if (from < to === low) low ? over.after(tr) : over.before(tr);
  });
  function drop(keep) {
    const d = drag; drag = null; if (!d?.on) return; const order = [...body.rows].map((r) => r.dataset.row), before = copy(); delete lines.get(d.id).dataset.dragging;
    const quiet = (e) => e.stopImmediatePropagation(); el.addEventListener("click", quiet, true); setTimeout(() => el.removeEventListener("click", quiet, true), 0); // the click that ends a drag opens no menu
    if (keep && order.join() !== data.rows.map((r) => r.id).join()) { data.rows.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)); draw(); tell("row-move", before); say(`Moved to row ${at(d.id) + 1}`); } else draw();
  }
  body.addEventListener("pointerup", () => drop(true)); body.addEventListener("pointercancel", () => drop(false));

  /* An open menu goes above everything, so the sideways scroll does not cut it off. */
  let open = null;
  function place() {
    if (!open?.isConnected || open.hidden) { open = null; return; } const b = open.parentElement.getBoundingClientRect(), h = open.offsetHeight, up = b.bottom + h + 8 > innerHeight && b.top - h - 8 > 0;
    Object.assign(open.style, { position: "fixed", right: "auto", bottom: "auto", margin: 0, maxHeight: "calc(100dvh - 16px)", overflowY: "auto", left: `${Math.max(8, Math.min(b.left, innerWidth - open.offsetWidth - 8))}px`, top: `${up ? b.top - h - 4 : Math.max(8, Math.min(b.bottom + 4, innerHeight - h - 8))}px` });
  }
  new MutationObserver((all) => { for (const { target: list } of all) if (list.matches(".kx-menu-list:not([hidden], :popover-open)")) { const held = document.activeElement; list.popover = "manual"; list.showPopover(); open = list; place(); held.focus({ preventScroll: true }); } }).observe(el, { subtree: true, attributeFilter: ["hidden"] });
  for (const type of ["scroll", "resize"]) addEventListener(type, (e) => { if (e.target !== open) place(); }, true);

  const api = {
    el, get data() { return copy(); }, get selected() { return data.rows.filter((r) => chosen.has(r.id)).map((r) => r.id); },
    set(next) { data = structuredClone({ columns: next.columns, rows: next.rows }); const n = chosen.size; chosen = new Set([...chosen].filter((id) => at(id) >= 0)); if (colAt(renaming) < 0) renaming = ""; glide(draw); if (chosen.size !== n) tellChosen(); },
    refresh() { if (lead) for (const r of data.rows) lines.get(r.id)?.cells[1].replaceChildren(...[lead.render(structuredClone(r))].filter(Boolean)); },
    select(ids) { chosen = new Set(ids.filter((id) => at(id) >= 0)); draw(); tellChosen(); },
    focusRow(id) { const f = firstField(id); f?.focus({ preventScroll: true }); f?.scrollIntoView({ block: "center", inline: "nearest" }); }
  };
  draw(); return api;
}
