/**
 * Kinetic — Dropdown Menu behavior (WAI-ARIA menu button pattern).
 * Idempotent: safe to re-run after rendering stories.
 *
 * Markup contract:
 *   .kx-menu[data-kx-menu]
 *     > button.kx-menu-trigger[aria-haspopup=menu][aria-expanded][aria-controls=<listId>]
 *     > ul.kx-menu-list#<listId>[role=menu][hidden]
 *         > li[role=none] > button.kx-menu-item[role=menuitem]
 *         > li[role=none] > button.kx-menu-item[role=menuitemradio][aria-checked]
 *         > li.kx-menu-separator[role=separator]
 *
 * Choosing an item dispatches "kx-menu-select" on the root with
 * detail.item = the chosen element, then closes the menu.
 * menuitemradio items are a single choice: choosing one sets aria-checked
 * on it and clears the others in the same list, and opening the menu
 * focuses the checked one.
 * An older window it would cover is minimized, see window-layers.js.
 */
import { registerWindow, windowOpened, canOpenWindow } from "../window-layers/window-layers.js";
const ITEM = "[role='menuitem'], [role='menuitemradio']";
export function initMenus(root = document) {
  for (const menu of root.querySelectorAll(".kx-menu[data-kx-menu]")) {
    if (menu.dataset.kxWired === "true") continue;
    menu.dataset.kxWired = "true";

    const trigger = menu.querySelector(".kx-menu-trigger");
    const list = menu.querySelector(".kx-menu-list");
    if (!trigger || !list) continue;

    const items = () => Array.from(list.querySelectorAll(ITEM))
      .filter((i) => i.getAttribute("aria-disabled") !== "true");
    for (const i of list.querySelectorAll(ITEM)) i.tabIndex = -1;

    const isOpen = () => !list.hidden;

    function open(focus = "first") {
      if (!canOpenWindow(list)) return;
      list.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      const all = items();
      const checked = all.find((i) => i.getAttribute("aria-checked") === "true");
      if (checked && focus !== "last") checked.focus();
      else if (all.length) (focus === "last" ? all[all.length - 1] : all[0]).focus();
      windowOpened(list);
    }

    function close({ restoreFocus = true } = {}) {
      if (!isOpen()) return;
      list.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      if (restoreFocus) trigger.focus();
    }

    function move(delta) {
      const all = items();
      const cur = all.indexOf(document.activeElement);
      all[(cur + delta + all.length) % all.length]?.focus();
    }

    function choose(item) {
      if (!item || item.getAttribute("aria-disabled") === "true") return;
      if (item.getAttribute("role") === "menuitemradio") {
        for (const r of list.querySelectorAll("[role='menuitemradio']")) r.setAttribute("aria-checked", String(r === item));
      }
      close();
      menu.dispatchEvent(new CustomEvent("kx-menu-select", { bubbles: true, detail: { item } }));
    }

    registerWindow(list, () => close({ restoreFocus: list.contains(document.activeElement) }));
    trigger.addEventListener("click", () => (isOpen() ? close() : open()));
    trigger.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); open("first"); }
      else if (e.key === "ArrowUp") { e.preventDefault(); open("last"); }
    });

    list.addEventListener("keydown", (e) => {
      const all = items();
      if (e.key === "ArrowDown")      { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp")   { e.preventDefault(); move(-1); }
      else if (e.key === "Home")      { e.preventDefault(); all[0]?.focus(); }
      else if (e.key === "End")       { e.preventDefault(); all[all.length - 1]?.focus(); }
      else if (e.key === "Escape")    { e.preventDefault(); close(); }
      else if (e.key === "Tab")       { close({ restoreFocus: false }); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(e.target.closest(ITEM)); }
      else if (e.key.length === 1 && /\S/.test(e.key)) {
        // Type-ahead: jump to the next item starting with that character.
        const ch = e.key.toLowerCase();
        const cur = all.indexOf(document.activeElement);
        const order = [...all.slice(cur + 1), ...all.slice(0, cur + 1)];
        order.find((i) => i.textContent.trim().toLowerCase().startsWith(ch))?.focus();
      }
    });

    list.addEventListener("click", (e) => choose(e.target.closest(ITEM)));

    document.addEventListener("pointerdown", (e) => {
      if (isOpen() && !menu.contains(e.target)) close({ restoreFocus: false });
    });
  }
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initMenus());
  } else {
    initMenus();
  }
}
