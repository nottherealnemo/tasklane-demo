/**
 * Kinetic — Prompt Composer behavior.
 * A growing text box with one button: Send, which becomes Stop while a reply is being written.
 *
 * Enter sends and Shift+Enter starts a new line. On a touch keyboard Enter starts a new line and the button sends.
 * Enter that only accepts a word in an input method (Vietnamese, Japanese …) never sends.
 * While busy, people can write the next question; it is sent when they press Send after the reply.
 *
 *   kx-prompt-submit   on the form, detail { text }. The box is emptied unless you call preventDefault().
 *   kx-prompt-stop     on the form: Stop was pressed.
 *   setPromptBusy(form, busy)   turn the button into Stop and back
 *   setPrompt(form, text)       fill the box, for example to edit a question
 */
const SEND = '<svg data-lucide="arrow-up" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>',
  STOP = '<svg data-lucide="square" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="18" height="18" x="3" y="3" rx="2"/></svg>';
const parts = (form) => ({ input: form.querySelector(".kx-prompt-composer-input"), button: form.querySelector(".kx-prompt-composer-bar button[type=submit]") });

function refresh(form) {
  const { input, button } = parts(form), busy = form.hasAttribute("data-busy");
  button.disabled = !busy && (input.disabled || !input.value.trim());
  if (!CSS.supports("field-sizing", "content")) { input.style.height = "auto"; input.style.height = `${input.scrollHeight}px`; }
}
export function setPromptBusy(form, busy) {
  const { input, button } = parts(form), held = document.activeElement === button;
  form.toggleAttribute("data-busy", busy);
  button.innerHTML = busy ? STOP : SEND; button.setAttribute("aria-label", busy ? "Stop" : "Send"); button.title = busy ? "Stop" : "Send";
  refresh(form);
  if (held && button.disabled) input.focus({ preventScroll: true }); // Send is empty now, so it cannot keep the focus
}
export function setPrompt(form, text) { parts(form).input.value = text; refresh(form); }

export function initPromptComposers(root = document) {
  for (const form of root.querySelectorAll(".kx-prompt-composer")) {
    if (form.dataset.kxWired === "true") continue;
    form.dataset.kxWired = "true";
    const { input, button } = parts(form);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim(); if (form.hasAttribute("data-busy") || !text) return;
      if (form.dispatchEvent(new CustomEvent("kx-prompt-submit", { bubbles: true, cancelable: true, detail: { text } }))) setPrompt(form, "");
    });
    // A click on Stop must not also submit; the second half of a double click on Send must not stop what it just sent.
    button.addEventListener("click", (e) => {
      if (!form.hasAttribute("data-busy")) return;
      e.preventDefault();
      if (e.detail < 2) form.dispatchEvent(new CustomEvent("kx-prompt-stop", { bubbles: true }));
    });
    input.addEventListener("input", () => refresh(form));
    input.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.shiftKey || e.isComposing || e.keyCode === 229 || matchMedia("(pointer: coarse)").matches) return;
      e.preventDefault(); if (!form.hasAttribute("data-busy")) form.requestSubmit();
    });
    form.addEventListener("click", (e) => { if (!e.target.closest("button, a, textarea")) input.focus(); });
    setPromptBusy(form, form.hasAttribute("data-busy"));
  }
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initPromptComposers());
  } else {
    initPromptComposers();
  }
}
