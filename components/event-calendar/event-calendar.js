/**
 * Kinetic — Event Calendar.
 * What is planned, by month, week or day. It shows events and says what was chosen; opening, adding and changing them is up to the page.
 *
 *   const calendar = createEventCalendar(el, {
 *     label: "Team calendar",
 *     events: [{ id: "a1", title: "Weekly review", date: "2026-10-15", start: "10:00", minutes: 30 }],
 *     view: "week", date: "2026-10-15"
 *   });
 *   el.addEventListener("kx-event-calendar-open", (e) => show(e.detail.id));
 *   el.addEventListener("kx-event-calendar-slot", (e) => add(e.detail.date, e.detail.start));
 *
 * Options: view "month" | "week" | "day"; date: a day to show; today and now ("HH:MM"): the browser's own unless given; weekStart: 0 Sunday to 6;
 * from, to: the hours a day shows at least (it grows for events outside them); min, max: the first and last day; addLabel: what adding is called; locale.
 * An event can carry data: { dept: "sales" }, which becomes data-dept on it, for a colour in --kx-event-calendar-event-color.
 *
 * kx-event-calendar-open   detail { id }            an event was chosen
 * kx-event-calendar-slot   detail { date, start }   an empty place was chosen; start is "" for a whole day. Never one that is over, or after max
 * kx-event-calendar-view   detail { view, date }    another view or period is shown
 *
 * Narrower than 640px a week does not fit: it shows as a day until there is room again, and a month shows counts with the chosen day's events under it.
 * Returns { el, view, date, set(options), focusEvent(id) }. Days and times are texts without a time zone. Texts are never read as HTML.
 */
const LEFT = '<svg data-lucide="chevron-left" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m15 18-6-6 6-6"/></svg>';
const RIGHT = '<svg data-lucide="chevron-right" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m9 18 6-6-6-6"/></svg>';
const PLUS = '<svg data-lucide="plus" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14"/><path d="M12 5v14"/></svg>';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (iso) => Date.parse(iso) / 864e5, iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10); // whole days in UTC, so no clock change can move them
const mins = (time) => { const [h, m] = time.split(":"); return +h * 60 + +m; }, clock = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const VIEWS = { month: "Month", week: "Week", day: "Day" }, NARROW = 640, STEP = 30;

export function createEventCalendar(el, options = {}) {
  const real = new Date(), local = new Date(real - real.getTimezoneOffset() * 6e4).toISOString();
  const o = { label: "Calendar", events: [], view: "month", today: local.slice(0, 10), now: local.slice(11, 16), weekStart: 1, locale: "en-US", from: 8, to: 18, min: "", max: "", addLabel: "Add", ...options };
  let day = num(o.date || o.today), view = VIEWS[o.view] ? o.view : "month", slot = -1, narrow = false; // day: the chosen one. slot: the minute the arrow keys are at
  const still = () => document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const say = (n, how) => new Date(n * 864e5).toLocaleDateString(o.locale, { ...how, timeZone: "UTC" }), long = (n) => say(n, { weekday: "long", month: "long", day: "numeric" });
  const time = (m) => new Date(m * 6e4).toLocaleTimeString(o.locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
  const tell = (name, detail) => el.dispatchEvent(new CustomEvent(`kx-event-calendar-${name}`, { bubbles: true, detail }));
  const shown = () => (narrow && view === "week" ? "day" : view), weekOf = (n) => n - ((new Date(n * 864e5).getUTCDay() - o.weekStart + 7) % 7), monthOf = (n) => iso(n).slice(0, 7);
  const on = (n) => o.events.filter((e) => num(e.date) === n).sort((a, b) => mins(a.start) - mins(b.start) || b.minutes - a.minutes);
  const before = (n, m) => n < num(o.today) || (n === num(o.today) && m < mins(o.now)), isOver = (e) => before(num(e.date), mins(e.start) + e.minutes - 1);
  const inside = (n) => (!o.min || n >= num(o.min)) && (!o.max || n <= num(o.max)), free = (n, m = 1440) => inside(n) && !before(n, m);
  const many = (n) => (n ? `${n} ${n === 1 ? "event" : "events"}` : "no events");

  el.classList.add("kx-event-calendar");
  el.innerHTML = `<div class="kx-event-calendar-bar"><div class="kx-event-calendar-move"><button type="button" class="kx-btn" data-intent="ghost" data-move="-1">${LEFT}</button><button type="button" class="kx-btn" data-intent="secondary" data-move="0">Today</button><button type="button" class="kx-btn" data-intent="ghost" data-move="1">${RIGHT}</button></div>
    <h2 class="kx-event-calendar-title"></h2>
    <div class="kx-event-calendar-views" role="group" aria-label="View">${Object.entries(VIEWS).map(([k, name]) => `<button type="button" class="kx-btn" data-intent="ghost" data-view="${k}">${name}</button>`).join("")}</div></div>
    <div class="kx-event-calendar-stage"><div class="kx-event-calendar-body"></div></div><p class="kx-event-calendar-sr" role="status"></p>`;
  const $ = (s) => el.querySelector(s), title = $("h2"), stage = $(".kx-event-calendar-stage"), body = $(".kx-event-calendar-body"), status = $("[role=status]");

  const button = (e, more = "") => `<button type="button" class="kx-event-calendar-event" data-key="e-${esc(e.id)}" data-event="${esc(e.id)}"${isOver(e) ? " data-over" : ""}${Object.entries(e.data || {}).map(([k, v]) => ` data-${esc(k)}="${esc(v)}"`).join("")} aria-label="${esc(`${e.title}, ${long(num(e.date))}, ${time(mins(e.start))} to ${time(mins(e.start) + e.minutes)}${isOver(e) ? ", over" : ""}`)}"${more}><span class="kx-event-calendar-text"><b>${esc(e.title)}</b> <span>${time(mins(e.start))}</span></span></button>`;

  function month() {
    const first = num(`${monthOf(day)}-01`), start = weekOf(first), next = num(iso(first + 31).slice(0, 7) + "-01"), weeks = Math.ceil((next - start) / 7), days = Array.from({ length: 7 }, (_, i) => start + i);
    const cell = (n) => {
      const all = on(n), most = all.length > 3 ? 2 : 3;
      return `<td data-date="${iso(n)}"${monthOf(n) === monthOf(day) ? "" : " data-outside"}${free(n) ? " data-free" : ""}${narrow ? ` aria-selected="${n === day}"` : ""}><button type="button" class="kx-event-calendar-day" data-key="d-${iso(n)}" data-day="${iso(n)}" tabindex="${n === day ? 0 : -1}"${n === num(o.today) ? ' aria-current="date"' : ""} aria-label="${esc(`${long(n)}, ${many(all.length)}`)}"><span>${+iso(n).slice(8)}</span>${narrow && all.length ? `<i>${all.length}</i>` : ""}</button>
        ${narrow ? "" : all.slice(0, most).map((e) => button(e)).join("") + (all.length > most ? `<button type="button" class="kx-event-calendar-more" data-day="${iso(n)}" data-key="m-${iso(n)}" aria-label="${esc(`${all.length - most} more on ${long(n)}`)}">${all.length - most} more</button>` : "")}</td>`;
    };
    const table = `<table class="kx-event-calendar-month" role="grid" aria-label="${esc(say(first, { month: "long", year: "numeric" }))}"><thead><tr>${days.map((n) => `<th scope="col"><abbr title="${say(n, { weekday: "long" })}">${say(n, { weekday: narrow ? "narrow" : "short" })}</abbr></th>`).join("")}</tr></thead><tbody>${Array.from({ length: weeks }, (_, w) => `<tr>${days.map((n) => cell(n + 7 * w)).join("")}</tr>`).join("")}</tbody></table>`;
    if (!narrow) return table; const all = on(day);
    return `${table}<section class="kx-event-calendar-list" aria-label="${esc(long(day))}"><header><h3>${esc(long(day))}</h3>${free(day) ? `<button type="button" class="kx-btn" data-intent="ghost" data-add="${iso(day)}" data-key="a" aria-label="${esc(`${o.addLabel}, ${long(day)}`)}">${PLUS}${esc(o.addLabel)}</button>` : ""}</header>${all.length ? all.map((e) => button(e)).join("") : "<p>Nothing planned.</p>"}</section>`;
  }

  /* Events that meet share the width. Each gets the first lane that is free, and all that hang together get as many lanes. */
  function lanes(all) {
    const out = []; let group = [], end = -1;
    const close = () => { const of = Math.max(0, ...group.map((g) => g.lane)) + 1; for (const g of group) out.push({ ...g, of }); group = []; };
    for (const e of all) { const a = mins(e.start), b = a + Math.max(e.minutes, STEP); if (a >= end) { close(); end = -1; } let lane = 0; while (group.some((g) => g.lane === lane && g.b > a)) lane++; group.push({ e, a, b, lane }); end = Math.max(end, b); }
    close(); return out;
  }
  function hours(first, count) {
    const days = Array.from({ length: count }, (_, i) => first + i), all = days.flatMap(on), from = Math.min(o.from, ...all.map((e) => Math.floor(mins(e.start) / 60))), to = Math.min(24, Math.max(o.to, ...all.map((e) => Math.ceil((mins(e.start) + Math.max(e.minutes, STEP)) / 60))));
    const open = Math.max(from * 60, Math.min(slot < 0 ? Math.max(from * 60, 540) : slot, to * 60 - STEP)); slot = open;
    const column = (n) => `<div class="kx-event-calendar-column" role="group" aria-label="${esc(`${long(n)}, ${many(on(n).length)}`)}"${n === num(o.today) ? " data-today" : ""}>${Array.from({ length: (to - from) * 60 / STEP }, (_, i) => { const m = from * 60 + i * STEP; return `<button type="button" class="kx-event-calendar-slot" data-key="s-${iso(n)}-${m}" data-date="${iso(n)}" data-minute="${m}" tabindex="${n === day && m === open ? 0 : -1}"${free(n, m) ? "" : ' aria-disabled="true"'} aria-label="${esc(`${o.addLabel}, ${long(n)}, ${time(m)}`)}"></button>`; }).join("")}
      ${lanes(on(n)).map(({ e, a, b, lane, of }) => button(e, ` style="--at:${(a - from * 60) / 60};--for:${(Math.min(b, to * 60) - a) / 60};--lane:${lane};--of:${of}"${of > 1 ? " data-shared" : ""}`)).join("")}${n === num(o.today) && mins(o.now) >= from * 60 && mins(o.now) <= to * 60 ? `<span class="kx-event-calendar-now" style="--at:${(mins(o.now) - from * 60) / 60}" aria-hidden="true"></span>` : ""}</div>`;
    return `<div class="kx-event-calendar-hours" style="--days:${count};--hours:${to - from}"${count > 1 ? " data-week" : ""}>${count > 1 ? `<div class="kx-event-calendar-heads">${days.map((n) => `<button type="button" data-day="${iso(n)}" data-key="h-${iso(n)}"${n === num(o.today) ? ' aria-current="date"' : ""} aria-label="${esc(`${long(n)}, ${many(on(n).length)}`)}"><small>${say(n, { weekday: "short" })}</small><span>${+iso(n).slice(8)}</span></button>`).join("")}</div>` : ""}
      <div class="kx-event-calendar-times" aria-hidden="true">${Array.from({ length: to - from }, (_, i) => `<span>${new Date((from + i) * 36e5).toLocaleTimeString(o.locale, { hour: "numeric", timeZone: "UTC" })}</span>`).join("")}</div>${days.map(column).join("")}</div>`;
  }

  /* The days that show, as [first, last]. */
  function span() { const v = shown(); if (v === "day") return [day, day]; if (v === "week") return [weekOf(day), weekOf(day) + 6]; const a = num(`${monthOf(day)}-01`); return [a, num(`${iso(a + 31).slice(0, 7)}-01`) - 1]; }
  function named() {
    const [a, b] = span(), v = shown(); if (v === "month") return say(day, { month: "long", year: "numeric" }); if (v === "day") return say(day, { weekday: narrow ? "short" : "long", month: "long", day: "numeric", year: "numeric" });
    return `${say(a, { month: "short", day: "numeric" })} – ${say(b, { month: monthOf(a) === monthOf(b) ? undefined : "short", day: "numeric" })}, ${iso(b).slice(0, 4)}`;
  }
  const away = (by) => { const v = shown(); if (v !== "month") return day + by * (v === "week" ? 7 : 1); const [a, b] = span(), to = by < 0 ? a - 1 : b + 1, last = num(`${iso(num(`${monthOf(to)}-01`) + 31).slice(0, 7)}-01`) - 1; return Math.min(last, num(`${monthOf(to)}-01`) + +iso(day).slice(8) - 1); };
  const clamp = (n) => Math.max(o.min ? num(o.min) : -Infinity, Math.min(o.max ? num(o.max) : Infinity, n));

  function draw() {
    const had = body.contains(document.activeElement) && document.activeElement.dataset.key, v = shown(), [a, b] = span(), today = num(o.today);
    body.innerHTML = v === "month" ? month() : hours(a, b - a + 1); title.textContent = named(); el.toggleAttribute("data-narrow", narrow); el.setAttribute("role", "region"); el.setAttribute("aria-label", o.label);
    for (const x of el.querySelectorAll("[data-view]")) { x.setAttribute("aria-pressed", String(x.dataset.view === v)); x.hidden = narrow && x.dataset.view === "week"; }
    for (const x of el.querySelectorAll("[data-move]")) { const by = +x.dataset.move, off = by ? !inside(by < 0 ? a - 1 : b + 1) : today >= a && today <= b && (v !== "month" || !narrow || day === today); if (by) x.setAttribute("aria-label", `${by < 0 ? "Previous" : "Next"} ${v}`); if (off) x.setAttribute("aria-disabled", "true"); else x.removeAttribute("aria-disabled"); }
    if (had) (body.querySelector(`[data-key="${CSS.escape(had)}"]`) || body.querySelector('[tabindex="0"]'))?.focus({ preventScroll: true });
  }
  /* Another period or view: the old one leaves, the new one comes in from the side it lies on. by: -1, 0 or 1. */
  function turn(change, by) {
    if (still()) { change(); draw(); return; }
    stage.querySelector("[data-leaving]")?.remove(); const old = body.cloneNode(true), from = stage.offsetHeight; old.dataset.leaving = ""; old.inert = true; old.setAttribute("aria-hidden", "true"); for (const n of old.querySelectorAll("[data-key]")) n.removeAttribute("data-key");
    change(); draw(); const to = stage.offsetHeight; stage.append(old);
    old.animate([{ opacity: 1 }, { opacity: 0, transform: `translateX(${-12 * by}px)` }], { duration: 120, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }).finished.then(() => old.remove(), () => old.remove());
    body.animate([{ opacity: 0, transform: by ? `translateX(${16 * by}px)` : "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 280, delay: 100, easing: "cubic-bezier(.2,0,0,1)", fill: "backwards" });
    if (Math.abs(from - to) > 1) stage.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 320, easing: "cubic-bezier(.4,0,.1,1)" });
  }
  function go(n, v = view, focus = "") { // focus: the key of what gets it
    n = clamp(n); const sign = () => [shown(), ...span()].join(), was = sign(), old = [day, view]; [day, view] = [n, v]; const stays = sign() === was; [day, view] = old;
    const by = v === view ? Math.sign(n - day) : 0, change = () => { day = n; view = v; }; if (stays) { change(); draw(); } else turn(change, by);
    if (focus) body.querySelector(`[data-key="${CSS.escape(focus)}"]`)?.focus();
    if (!stays) { status.textContent = title.textContent; tell("view", { view, date: iso(day) }); }
  }

  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"), d = b?.dataset;
    if (!b) { const td = e.target.closest("td[data-date]"); if (td && narrow) go(num(td.dataset.date)); else if (td?.hasAttribute("data-free")) tell("slot", { date: td.dataset.date, start: "" }); return; }
    if (!el.contains(b) || b.getAttribute("aria-disabled") === "true") return;
    if (d.event !== undefined) tell("open", { id: d.event }); else if (d.view) go(day, d.view); else if (d.move) go(+d.move ? away(+d.move) : num(o.today));
    else if (d.add) tell("slot", { date: d.add, start: "" }); else if (d.minute) { slot = +d.minute; day = num(d.date); for (const s of body.querySelectorAll(".kx-event-calendar-slot")) s.tabIndex = s === b ? 0 : -1; tell("slot", { date: d.date, start: clock(slot) }); }
    else if (d.day) { if (narrow && shown() === "month") go(num(d.day), view, `d-${d.day}`); else { slot = -1; go(num(d.day), "day"); body.querySelector('[tabindex="0"]')?.focus({ preventScroll: true }); } }
  });
  el.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return; const { day: at, minute } = e.target.dataset, inMonth = e.target.matches(".kx-event-calendar-day"); if (!inMonth && !minute) return;
    let n = num(inMonth ? at : e.target.dataset.date), m = +minute; const week = weekOf(n), here = body.querySelectorAll(".kx-event-calendar-slot"), step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (step) n += step; else if (e.key === "PageUp" || e.key === "PageDown") { day = n; n = away(e.key === "PageUp" ? -1 : 1); }
    else if (inMonth) { if (e.key === "ArrowDown") n += 7; else if (e.key === "ArrowUp") n -= 7; else if (e.key === "Home") n = week; else if (e.key === "End") n = week + 6; else return; }
    else if (e.key === "ArrowDown") m += STEP; else if (e.key === "ArrowUp") m -= STEP; else if (e.key === "Home") m = +here[0].dataset.minute; else if (e.key === "End") m = +here[here.length - 1].dataset.minute; else return;
    e.preventDefault(); if (!inside(n) || (!inMonth && (m < +here[0].dataset.minute || m > +here[here.length - 1].dataset.minute))) return;
    if (!inMonth) slot = m; go(n); body.querySelector('[tabindex="0"]').focus();
  });
  narrow = el.clientWidth > 0 && el.clientWidth < NARROW;
  new ResizeObserver(() => { const w = el.clientWidth; if (w && narrow !== w < NARROW) { narrow = w < NARROW; draw(); } }).observe(el);
  day = clamp(day); draw();

  return {
    el, get view() { return view; }, get date() { return iso(day); },
    /** Takes any of the options. Events that are new draw in, one that moved glides to its new place. */
    set(next) {
      const { view: v, date, ...rest } = next, at = () => new Map([...body.querySelectorAll("[data-event]")].map((n) => [n.dataset.event, n])), was = new Map([...at()].map(([id, n]) => [id, n.getBoundingClientRect()]));
      Object.assign(o, rest); if (v && v !== view || date && num(date) !== day) go(date ? num(date) : day, v || view); else draw();
      if (still() || !rest.events || stage.querySelector("[data-leaving]")) return;
      for (const [id, n] of at()) { const old = was.get(id), r = n.getBoundingClientRect(); if (!old) n.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,0,0,1)" }); else if (Math.abs(old.x - r.x) + Math.abs(old.y - r.y) > 1) n.animate([{ transform: `translate(${old.x - r.x}px, ${old.y - r.y}px)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.4,0,.1,1)" }); }
    },
    focusEvent(id) { const n = body.querySelector(`[data-event="${CSS.escape(id)}"]`); n?.focus(); return !!n; }
  };
}
