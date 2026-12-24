/**
 * Kinetic — Combobox behavior.
 * Filters a listbox as the user types. Idempotent: safe to re-run after rendering stories.
 *
 * Markup contract:
 *   .kx-combobox[data-kx-combobox]
 *     > .kx-combobox-input[role=combobox][aria-controls=<menuId>]
 *     > ul.kx-combobox-menu#<menuId>[role=listbox][hidden]
 *         > li.kx-combobox-option[role=option]
 */
import { registerWindow, windowOpened } from "../window-layers/window-layers.js";

export function initComboboxes(root = document) {
  const boxes = root.querySelectorAll(".kx-combobox[data-kx-combobox]");
  for (const box of boxes) {
    if (box.dataset.kxWired === "true") continue;
    box.dataset.kxWired = "true";

    const input = box.querySelector(".kx-combobox-input");
    const menu  = box.querySelector(".kx-combobox-menu");
    if (!input || !menu) continue;

    const options = Array.from(menu.querySelectorAll(".kx-combobox-option"));
    options.forEach((o, i) => {
      if (!o.id) o.id = `${menu.id || "cbmenu"}-opt-${i}`;
    });

    let activeIndex = -1;

    function visibleOptions() {
      return options.filter((o) => !o.hidden);
    }

    function setActive(index) {
      const vis = visibleOptions();
      if (!vis.length) { activeIndex = -1; input.removeAttribute("aria-activedescendant"); return; }
      activeIndex = Math.max(0, Math.min(index, vis.length - 1));
      options.forEach((o) => o.removeAttribute("data-active"));
      const chosen = vis[activeIndex];
      chosen.setAttribute("data-active", "true");
      input.setAttribute("aria-activedescendant", chosen.id);
      chosen.scrollIntoView({ block: "nearest" });
    }

    function open() {
      if (!menu.hidden) return;
      menu.hidden = false;
      input.setAttribute("aria-expanded", "true");
      if (activeIndex < 0) setActive(0);
      windowOpened(menu);
    }

    function close() {
      menu.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      options.forEach((o) => o.removeAttribute("data-active"));
      activeIndex = -1;
    }

    function filter() {
      const q = input.value.trim().toLowerCase();
      let any = false;
      for (const o of options) {
        const match = !q || o.textContent.toLowerCase().includes(q);
        o.hidden = !match;
        if (match) any = true;
      }
      let empty = menu.querySelector(".kx-combobox-empty");
      if (!any) {
        if (!empty) {
          empty = document.createElement("li");
          empty.className = "kx-combobox-empty";
          empty.setAttribute("role", "presentation");
          empty.textContent = "No matches";
          menu.appendChild(empty);
        }
        empty.hidden = false;
      } else if (empty) {
        empty.hidden = true;
      }
      setActive(0);
    }

    function selectActive() {
      const vis = visibleOptions();
      if (activeIndex < 0 || !vis[activeIndex]) return;
      const chosen = vis[activeIndex];
      input.value = chosen.textContent.trim();
      options.forEach((o) => o.setAttribute("aria-selected", "false"));
      chosen.setAttribute("aria-selected", "true");
      close();
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }

    registerWindow(menu, close);
    input.addEventListener("focus", () => { filter(); open(); });
    input.addEventListener("input", () => { open(); filter(); });
    input.addEventListener("keydown", (e) => {
      const vis = visibleOptions();
      if (e.key === "ArrowDown") { e.preventDefault(); open(); setActive(Math.min(activeIndex + 1, vis.length - 1)); }
      else if (e.key === "ArrowUp")   { e.preventDefault(); open(); setActive(Math.max(activeIndex - 1, 0)); }
      else if (e.key === "Home")      { if (!menu.hidden) { e.preventDefault(); setActive(0); } }
      else if (e.key === "End")       { if (!menu.hidden) { e.preventDefault(); setActive(vis.length - 1); } }
      else if (e.key === "Enter")     { if (!menu.hidden) { e.preventDefault(); selectActive(); } }
      else if (e.key === "Escape")    { if (!menu.hidden) { e.preventDefault(); close(); } }
    });

    menu.addEventListener("mousedown", (e) => {
      const opt = e.target.closest(".kx-combobox-option");
      if (!opt || opt.hidden) return;
      e.preventDefault();
      const vis = visibleOptions();
      activeIndex = vis.indexOf(opt);
      selectActive();
    });

    document.addEventListener("click", (e) => {
      if (!box.contains(e.target)) close();
    });
  }
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initComboboxes());
  } else {
    initComboboxes();
  }
}
