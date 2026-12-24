/**
 * Kinetic — Chat Panel behavior.
 * A chat that opens over a corner of the page while the page stays usable, and fills a phone's screen.
 * Idempotent: safe to re-run after rendering stories.
 *
 * Markup contract:
 *   button[data-opens-chat="#<id>"][aria-haspopup=dialog][aria-expanded][aria-controls=<id>]   (.kx-chat-launcher floats in the corner)
 *   dialog.kx-chat-panel#<id>[aria-labelledby=<titleId>]   with a [data-chat-close] button, a .kx-conversation and a .kx-prompt-composer
 *
 * Opening moves the focus to the text box; Escape or Close returns it to the button that opened it. Closing keeps the
 * conversation, and a reply being written goes on: when it ends, the launcher gets a dot and says "New reply".
 * A window that opens later and would be covered by it minimizes it to its launcher, see window-layers.js: the conversation, what was
 * typed and a reply being written all go on, the focus stays with the newer window, and it stays minimized until someone opens it.
 * On a phone it is modal (needs dialog.js, which keeps Tab inside). kx-chat-panel-toggle on the panel, detail { open }.
 */
import { registerWindow, windowOpened, canOpenWindow } from "../window-layers/window-layers.js";

const PHONE = "(max-width: 640px)"; // the same in chat-panel.css

export function initChatPanels(root = document) {
  for (const panel of root.querySelectorAll("dialog.kx-chat-panel")) {
    if (panel.dataset.kxWired === "true") continue;
    panel.dataset.kxWired = "true";
    const openers = [...document.querySelectorAll("[data-opens-chat]")].filter((b) => b.dataset.opensChat === `#${panel.id}`), phone = matchMedia(PHONE);
    const news = document.createElement("span"); news.className = "kx-chat-panel-news"; news.setAttribute("role", "status"); panel.after(news);
    let from = openers[0], minimized = false;

    const show = () => { if (phone.matches) panel.showModal(); else panel.show(); };
    function sync(open) {
      for (const b of openers) { b.setAttribute("aria-expanded", String(open)); if (open) b.removeAttribute("data-unread"); }
      if (open) news.textContent = "";
      panel.dispatchEvent(new CustomEvent("kx-chat-panel-toggle", { bubbles: true, detail: { open } }));
    }
    function open() {
      if (panel.open || !canOpenWindow(panel)) return;
      minimized = false; show(); sync(true); windowOpened(panel);
      const target = phone.matches ? panel.querySelector(".kx-conversation-log") : panel.querySelector("textarea"); // on a phone the keyboard would cover the chat
      (target ?? panel).focus({ preventScroll: true });
    }
    for (const b of openers) b.addEventListener("click", () => { from = b; panel.open ? panel.close() : open(); });
    panel.addEventListener("click", (e) => { if (e.target.closest("[data-chat-close]")) panel.close(); });
    panel.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !e.defaultPrevented && !e.isComposing && !panel.matches(":modal")) { e.preventDefault(); panel.close(); }
    });
    panel.addEventListener("close", (e) => { if (e.target === panel && !panel.open) { sync(false); if (!minimized) from?.focus({ preventScroll: true }); minimized = false; } });
    registerWindow(panel, () => {
      const held = panel.contains(document.activeElement);
      minimized = true; panel.close(); if (held) from?.focus({ preventScroll: true }); // so the newer window can give it back
    });
    // Turning a tablet or resizing: modal and not modal are different ways of being open.
    phone.addEventListener("change", () => {
      if (!panel.open) return;
      const held = panel.contains(document.activeElement) ? document.activeElement : null;
      panel.close(); show(); held?.focus({ preventScroll: true });
    });
    panel.addEventListener("kx-chat-message-state", (e) => {
      if (panel.open || !["done", "failed"].includes(e.detail.state)) return;
      for (const b of openers) b.setAttribute("data-unread", "");
      news.textContent = `New reply from ${e.detail.message.name}`;
    });
  }
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initChatPanels());
  } else {
    initChatPanels();
  }
}
