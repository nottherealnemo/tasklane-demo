/**
 * Kinetic — Dialog behavior.
 * Wires any element with [data-opens="#id"] to showModal() on that <dialog>.
 * Restores focus to the opener on close.
 * Keeps Tab and Shift+Tab inside the open modal: showModal() makes the rest of
 * the page inert, but Tab past the last control still leaves the document (to
 * the browser UI, or to the parent page when it runs inside an iframe).
 * A press that starts and ends on the backdrop closes the dialog with
 * returnValue "dismiss", unless it has data-close-on-overlay="false".
 * Alert Dialog never closes this way.
 * While an Alert Dialog waits, no other dialog opens over it (window-layers.js).
 */
import "../window-layers/window-layers.js";

const TABBABLE =
  "a[href], area[href], button:not([disabled]), input:not([disabled]):not([type='hidden']), " +
  "select:not([disabled]), textarea:not([disabled]), summary, iframe, [contenteditable='true'], [tabindex]";

// Rendered and visible, as the browser's own Tab order sees it. visibility:hidden
// (set on the element or inherited) keeps a box but is skipped by Tab.
const shown = (el) => el.checkVisibility
  ? el.checkVisibility({ visibilityProperty: true })
  : el.getClientRects().length > 0 && getComputedStyle(el).visibility === "visible";

function tabbables(dlg) {
  return [...dlg.querySelectorAll(TABBABLE)].filter((el) => {
    if (el.tabIndex < 0 || el.closest("[inert]") || !shown(el)) return false;
    // A radio group is one Tab stop: its checked radio, or the first if none is checked.
    if (el.type === "radio" && el.name) {
      const group = [...(el.form ?? dlg).querySelectorAll(`input[type='radio'][name="${CSS.escape(el.name)}"]`)];
      const checked = group.find((r) => r.checked);
      return checked ? el === checked : el === group[0];
    }
    return true;
  });
}

function wrapTab(e) {
  if (e.key !== "Tab" || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const active = document.activeElement;
  const dlg = active?.closest?.("dialog:modal") ?? [...document.querySelectorAll("dialog:modal")].pop();
  if (!dlg) return;
  const items = tabbables(dlg);
  if (!items.length) { e.preventDefault(); return; }
  const first = items[0], last = items[items.length - 1];
  const inside = dlg.contains(active) && active !== dlg;
  if (e.shiftKey && (!inside || active === first)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (!inside || active === last)) { e.preventDefault(); first.focus(); }
}

function wireBackdrop(dlg) {
  if (dlg.dataset.kxOverlayWired === "true") return;
  dlg.dataset.kxOverlayWired = "true";
  // The panel fills the dialog box, so an event on the <dialog> itself hit the
  // backdrop. A drag between panel and backdrop also ends in a click on the
  // <dialog>, so both ends of the press have to be checked.
  let down = false, up = false;
  dlg.addEventListener("pointerdown", (e) => { down = e.target === dlg; up = false; });
  dlg.addEventListener("pointerup", (e) => { up = e.target === dlg; });
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg && down && up && dlg.dataset.closeOnOverlay !== "false") dlg.close("dismiss");
  });
}

let tabWrapped = false;

export function initDialogs(root = document) {
  if (!tabWrapped && typeof document !== "undefined") {
    tabWrapped = true;
    document.addEventListener("keydown", wrapTab);
  }
  for (const dlg of root.querySelectorAll("dialog.kx-dialog:not(.kx-alert-dialog)")) wireBackdrop(dlg);
  const openers = root.querySelectorAll("[data-opens]");
  for (const opener of openers) {
    opener.addEventListener("click", () => {
      const sel = opener.getAttribute("data-opens");
      const dlg = sel && root.querySelector(sel);
      if (!(dlg instanceof HTMLDialogElement)) return;
      const restoreTo = opener;
      dlg.showModal();
      if (dlg.open) dlg.addEventListener("close", () => restoreTo.focus(), { once: true });
    });
  }
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initDialogs());
  } else {
    initDialogs();
  }
}
