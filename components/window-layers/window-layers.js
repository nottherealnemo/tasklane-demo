/**
 * Kinetic — Window Layers: one rule for windows that would cover each other.
 * The window that was opened last is the one people want to read, so an older one in its way is minimized. Nothing has to be
 * called for Kinetic's own windows: Dialog, Popover, Chat Panel, Dropdown Menu, Combobox and Date Picker load this file.
 *
 * From high to low:
 *   1. must be answered   dialog.kx-alert-dialog, or any modal <dialog data-must-answer>. Never minimized, and nothing lower opens over it.
 *   2. modal              every other <dialog> opened with showModal(): Dialog, Sheet, Command Palette, Image Viewer. Minimizes every floating
 *                         window. One opened from inside another lies on top of it and leads back to it.
 *   3. floating           what is registered here: Chat Panel (also when it fills a phone), Popover, menus and pickers. Minimizes older
 *                         floating windows it would overlap, and does not open over a modal it is not part of.
 *   —  Hover Card, Tooltip and Toast are not windows: they minimize nothing.
 * A window never minimizes the one it is in, so a menu or picker inside a window leaves that window open.
 *
 * To minimize is up to the window: a Chat Panel goes back to its launcher and keeps everything, a menu closes.
 * It stays that way: nothing is opened again when the newer window closes.
 */
const MUST = "dialog.kx-alert-dialog, dialog[data-must-answer]", PREVIEW = ".kx-hover-card, .kx-tooltip";
const floating = new WeakMap(); // element → its minimize()
const order = new Set();        // the floating ones that were opened, oldest first

const isOpen = (el) => el.isConnected && (el.localName === "dialog" ? el.open : !el.hidden);
function overlap(a, b) {
  const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
  return p.width > 0 && q.width > 0 && p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom;
}

/** Minimize the floating windows that are older than el and in its way. all: a modal, which is in the way of every one. */
function clear(el, all = false) {
  for (const other of [...order]) {
    if (other === el) break;
    if (!isOpen(other)) order.delete(other);
    else if (!other.contains(el) && !el.contains(other) && (all || overlap(el, other))) { order.delete(other); floating.get(other)(); }
  }
}
const again = () => { for (const el of [...order]) if (isOpen(el)) clear(el); };
const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(again); // its content can grow after it opened

/** A floating window. minimize() puts it away without moving the focus out of the window that takes its place. */
export function registerWindow(el, minimize) { floating.set(el, minimize); }

/** Call when it has opened and is in its place. Also for a part of the page someone just opened, such as a reading pane: it is not registered, but nothing should cover it. */
export function windowOpened(el) {
  order.delete(el);
  if (floating.has(el)) { order.add(el); sizes?.observe(el); }
  clear(el);
}

/** Whether el may open now, or a higher window is waiting. A <dialog> that may not simply does not open. */
export function canOpenWindow(el) {
  const above = [...document.querySelectorAll("dialog:modal")].filter((d) => d !== el && !floating.has(d) && !d.contains(el));
  return above.some((d) => d.matches(MUST)) ? el.matches(MUST) : !floating.has(el) || !above.length;
}

if (typeof window !== "undefined" && window.document) {
  // Every <dialog> says so before it opens, whoever opens it.
  document.addEventListener("beforetoggle", (e) => {
    if (e.target.localName !== "dialog" || e.newState !== "open") return;
    if (!canOpenWindow(e.target)) e.preventDefault();
    else if (!floating.has(e.target)) clear(e.target, true);
    else { order.delete(e.target); order.add(e.target); }
  }, true);
  // Once open: a floating dialog, and anything an app shows with the popover attribute.
  document.addEventListener("toggle", (e) => {
    if (e.newState !== "open" || !isOpen(e.target)) return;
    if (order.has(e.target)) { sizes?.observe(e.target); clear(e.target); }
    else if (e.target.popover && !e.target.matches(PREVIEW)) windowOpened(e.target);
  }, true);
  addEventListener("resize", () => requestAnimationFrame(again));
}
