/**
 * Kinetic — Command Palette behavior.
 * A modal <dialog> holding a combobox input and a grouped listbox of
 * commands. Opening from a [data-opens] button and focus return come from
 * components/dialog/dialog.js; this adds the keyboard shortcut, filtering,
 * the active option, the empty state and running a command.
 * Idempotent: safe to re-run after rendering stories.
 *
 * Markup contract:
 *   dialog.kx-command-palette[data-kx-command-palette][data-shortcut="k"]?
 *     > .kx-command-palette-panel
 *       > input.kx-command-palette-input[role=combobox][aria-controls=<listId>]
 *       > div.kx-command-palette-list#<listId>[role=listbox]
 *           > div.kx-command-palette-group[role=group][aria-labelledby]
 *               > div.kx-command-palette-group-label
 *               > div.kx-command-palette-item[role=option][data-command][data-keywords]?
 *       > p.kx-command-palette-empty[hidden]
 *
 * Choosing an item closes the dialog (returnValue = the command id) and
 * dispatches "kx-command" on the dialog with detail.command and detail.item.
 */
let shortcutBound = false;

export function initCommandPalettes(root = document) {
  for (const dlg of root.querySelectorAll("dialog.kx-command-palette[data-kx-command-palette]")) {
    if (dlg.dataset.kxWired === "true") continue;
    dlg.dataset.kxWired = "true";

    const input = dlg.querySelector(".kx-command-palette-input");
    const list  = dlg.querySelector(".kx-command-palette-list");
    const empty = dlg.querySelector(".kx-command-palette-empty");
    if (!input || !list) continue;

    const items = Array.from(list.querySelectorAll("[role='option']"));
    items.forEach((it, i) => { if (!it.id) it.id = `${list.id || "cmd"}-opt-${i}`; });
    const visible = () => items.filter((it) => !it.hidden && it.getAttribute("aria-disabled") !== "true");
    let active = null;

    function setActive(it) {
      if (active) active.removeAttribute("data-active");
      active = it ?? null;
      if (active) {
        active.setAttribute("data-active", "true");
        input.setAttribute("aria-activedescendant", active.id);
        active.scrollIntoView({ block: "nearest" });
      } else {
        input.removeAttribute("aria-activedescendant");
      }
    }

    function filter() {
      const q = input.value.trim().toLowerCase();
      for (const it of items) {
        const hay = `${it.textContent} ${it.dataset.keywords ?? ""}`.toLowerCase();
        it.hidden = q !== "" && !q.split(/\s+/).every((w) => hay.includes(w));
      }
      for (const g of list.querySelectorAll(".kx-command-palette-group")) {
        g.hidden = !g.querySelector("[role='option']:not([hidden])");
      }
      const vis = visible();
      if (empty) {
        empty.hidden = vis.length > 0 || dlg.dataset.state === "loading";
        const term = empty.querySelector("[data-query]");
        if (term) term.textContent = input.value.trim();
      }
      input.setAttribute("aria-expanded", String(vis.length > 0));
      setActive(vis[0]);
    }

    function run(it) {
      if (!it || it.hidden || it.getAttribute("aria-disabled") === "true") return;
      const command = it.dataset.command ?? it.textContent.trim();
      // Fire after "close", whose earlier listeners return focus to the opener,
      // so a command that moves focus somewhere else is not overridden.
      dlg.addEventListener("close", () => {
        dlg.dispatchEvent(new CustomEvent("kx-command", { bubbles: true, detail: { command, item: it } }));
      }, { once: true });
      dlg.close(command);
    }

    input.addEventListener("input", filter);
    input.addEventListener("keydown", (e) => {
      const vis = visible();
      const i = vis.indexOf(active);
      if (e.key === "ArrowDown")    { e.preventDefault(); setActive(vis[(i + 1) % vis.length]); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(vis[(i - 1 + vis.length) % vis.length]); }
      else if (e.key === "Enter")   { e.preventDefault(); run(active); }
    });

    list.addEventListener("click", (e) => run(e.target.closest("[role='option']")));
    list.addEventListener("pointermove", (e) => {
      const it = e.target.closest("[role='option']");
      if (it && it !== active && it.getAttribute("aria-disabled") !== "true") setActive(it);
    });

    // The panel fills the dialog box, so a click on the <dialog> itself hit the backdrop.
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(""); });

    // Start fresh every time it opens.
    dlg.addEventListener("close", () => { input.value = ""; filter(); });
    filter();
  }

  if (!shortcutBound && typeof document !== "undefined") {
    shortcutBound = true;
    document.addEventListener("keydown", (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      const dlg = Array.from(document.querySelectorAll("dialog.kx-command-palette[data-shortcut]"))
        .find((d) => e.key.toLowerCase() === d.dataset.shortcut.toLowerCase());
      if (!dlg) return;
      e.preventDefault();
      if (dlg.open) { dlg.close(""); return; }
      if (document.querySelector("dialog:modal:not(.kx-chat-panel)")) return; // never stack on another modal; a chat gives way
      const opener = document.activeElement;
      dlg.addEventListener("close", () => opener?.focus?.(), { once: true });
      dlg.showModal();
      dlg.querySelector(".kx-command-palette-input")?.focus();
    });
  }
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initCommandPalettes());
  } else {
    initCommandPalettes();
  }
}
