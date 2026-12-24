/**
 * Kinetic — Popover behavior (non-modal dialog, disclosure-style trigger).
 * Idempotent: safe to re-run after rendering stories.
 *
 * Markup contract:
 *   .kx-popover-wrap[data-align?="end"]
 *     > button.kx-popover-trigger[aria-haspopup=dialog][aria-expanded][aria-controls=<id>]
 *     > div.kx-popover#<id>[role=dialog][aria-labelledby=<titleId>][hidden]
 *         > [data-popover-close]   (optional; any button that should close it)
 *
 * Opening moves focus into the popover ([autofocus], else the first focusable
 * control, else the popover itself). Escape and [data-popover-close] close it
 * and return focus to the trigger. Tapping or tabbing outside closes it
 * without moving focus. It flips above the trigger when there is no room
 * below and shifts sideways to stay inside the viewport.
 * Opening and closing dispatch "kx-popover-toggle" on the popover, detail { open }.
 * An older window it would cover is minimized, see window-layers.js.
 */
import { registerWindow, windowOpened, canOpenWindow } from "../window-layers/window-layers.js";

const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

export function initPopovers(root = document) {
  for (const wrap of root.querySelectorAll(".kx-popover-wrap")) {
    if (wrap.dataset.kxWired === "true") continue;
    const trigger = wrap.querySelector(":scope > .kx-popover-trigger");
    const pop = wrap.querySelector(":scope > .kx-popover");
    if (!trigger || !pop) continue;
    wrap.dataset.kxWired = "true";
    if (!pop.hasAttribute("tabindex")) pop.tabIndex = -1;

    const isOpen = () => !pop.hidden;

    function place() {
      pop.removeAttribute("data-side");
      pop.style.setProperty("--kx-popover-shift", "0px");
      const inset = parseFloat(getComputedStyle(pop).getPropertyValue("--kx-popover-viewport-inset")) || 8;
      const t = trigger.getBoundingClientRect();
      let r = pop.getBoundingClientRect();
      if (r.bottom > innerHeight - inset && t.top - r.height - (r.top - t.bottom) >= inset) {
        pop.setAttribute("data-side", "top");
        r = pop.getBoundingClientRect();
      }
      const shift = r.left < inset ? inset - r.left
                  : r.right > innerWidth - inset ? innerWidth - inset - r.right : 0;
      if (shift) pop.style.setProperty("--kx-popover-shift", `${Math.round(shift)}px`);
    }

    function open() {
      if (isOpen() || !canOpenWindow(pop)) return;
      pop.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      place();
      (pop.querySelector("[autofocus]") ?? pop.querySelector(FOCUSABLE) ?? pop).focus();
      pop.dispatchEvent(new CustomEvent("kx-popover-toggle", { bubbles: true, detail: { open: true } }));
      windowOpened(pop);
    }

    function close({ restoreFocus = true } = {}) {
      if (!isOpen()) return;
      pop.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      if (restoreFocus) trigger.focus();
      pop.dispatchEvent(new CustomEvent("kx-popover-toggle", { bubbles: true, detail: { open: false } }));
    }

    registerWindow(pop, () => close({ restoreFocus: pop.contains(document.activeElement) }));
    trigger.addEventListener("click", () => (isOpen() ? close() : open()));
    pop.addEventListener("click", (e) => { if (e.target.closest("[data-popover-close]")) close(); });
    wrap.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen()) { e.preventDefault(); e.stopPropagation(); close(); }
    });
    // Tabbing out of the popover closes it; focus stays where the person went.
    wrap.addEventListener("focusout", (e) => {
      if (isOpen() && e.relatedTarget && !wrap.contains(e.relatedTarget)) close({ restoreFocus: false });
    });
    document.addEventListener("pointerdown", (e) => {
      if (isOpen() && !wrap.contains(e.target)) close({ restoreFocus: false });
    });
    addEventListener("resize", () => { if (isOpen()) place(); });
    pop.addEventListener("kx-popover-close-request", () => close());
  }
}

/** Close a popover from app code (e.g. after a successful save); focus returns to its trigger. */
export function closePopover(pop) {
  pop?.dispatchEvent(new CustomEvent("kx-popover-close-request"));
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initPopovers());
  } else {
    initPopovers();
  }
}
