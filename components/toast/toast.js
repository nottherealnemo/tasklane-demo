/**
 * Kinetic — Toast behavior.
 *
 * showToast({ title, body?, tone?, duration?, action? }) adds a toast to the
 * page's live region and returns a dismiss() function. duration is in ms; the
 * default is 5000 (10000 when there is an action), and 0 keeps the toast until
 * it is dismissed.
 *
 * action = { label, onAction } adds one button (for example "Undo") before
 * the dismiss button. Choosing it dismisses the toast, then calls onAction().
 * The same outcome must also be reachable in the page, because a toast can
 * disappear before someone gets to it.
 * The timer pauses while the pointer is over the toast or focus is inside
 * it, so people have time to read it (WCAG 2.2.1).
 *
 * Declarative triggers: any element with [data-toast-title] shows a toast on
 * click, using data-toast-body, data-toast-tone and data-toast-duration.
 *
 * Toasts that would not fit in the viewport wait their turn and appear, with
 * their full time, as earlier ones leave. Nothing is dropped.
 * If a toast is dismissed while it holds focus, focus goes back to what was
 * focused when it was shown, else to another toast, else to where it came from.
 *
 * The region (ol.kx-toast-region[role=status]) is created up front by
 * initToasts(), because screen readers only announce changes to a live
 * region that already existed.
 */
const DEFAULT_DURATION = 5000;
const ACTION_DURATION = 10000;

function getRegion() {
  let region = document.querySelector(".kx-toast-region");
  if (!region) {
    region = document.createElement("ol");
    region.className = "kx-toast-region";
    region.setAttribute("role", "status");
    region.setAttribute("aria-live", "polite");
    region.setAttribute("aria-label", "Notifications");
    document.body.appendChild(region);
  }
  return region;
}

// Toasts waiting for room, oldest first. Each entry tries to show itself.
const waiting = [];

function fits(region) {
  const inset = parseFloat(getComputedStyle(region).getPropertyValue("--kx-toast-inset")) || 16;
  return region.getBoundingClientRect().top >= inset; // measured where the region sits: an app may raise it above a tab bar
}
function showWaiting() {
  while (waiting.length && waiting[0]()) waiting.shift();
}

export function showToast({ title, body = "", tone = "neutral", duration, action } = {}) {
  if (duration === undefined) duration = action ? ACTION_DURATION : DEFAULT_DURATION;
  const region = getRegion();
  const toast = document.createElement("li");
  toast.className = "kx-toast";
  if (tone !== "neutral") toast.dataset.tone = tone;

  const content = document.createElement("div");
  content.className = "kx-toast-content";
  const t = document.createElement("p");
  t.className = "kx-toast-title";
  t.textContent = title;
  content.appendChild(t);
  if (body) {
    const b = document.createElement("p");
    b.className = "kx-toast-body";
    b.textContent = body;
    content.appendChild(b);
  }

  const close = document.createElement("button");
  close.type = "button";
  close.className = "kx-toast-close";
  close.setAttribute("aria-label", "Dismiss notification");
  // Lucide "x" icon (icons/lucide; ISC and MIT, see LICENSE-lucide.txt).
  close.innerHTML = '<svg data-lucide="x" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

  let actionButton = null;
  if (action && action.label) {
    actionButton = document.createElement("button");
    actionButton.type = "button";
    actionButton.className = "kx-toast-action";
    actionButton.textContent = action.label;
  }

  toast.append(content, ...(actionButton ? [actionButton] : []), close);

  const trigger = document.activeElement;
  let cameFrom = null;
  let timer = 0;
  let remaining = duration;
  let startedAt = 0;
  let gone = false;

  function tryShow() {
    region.appendChild(toast);
    if (region.children.length > 1 && !fits(region)) { toast.remove(); return false; }
    start();
    return true;
  }
  function handOffFocus() {
    if (!toast.contains(document.activeElement)) return;
    const others = [...region.querySelectorAll(".kx-toast:not([data-leaving]) .kx-toast-close")].reverse();
    for (const el of [trigger, ...others, cameFrom]) {
      if (!el || el === document.body || toast.contains(el)) continue;
      el.focus();
      if (document.activeElement === el) return;
    }
  }
  function remove() {
    if (!toast.isConnected) return;
    toast.remove();
    showWaiting();
  }
  function dismiss() {
    if (gone) return;
    gone = true;
    clearTimeout(timer);
    const queued = waiting.indexOf(tryShow);
    if (queued >= 0) { waiting.splice(queued, 1); showWaiting(); return; }
    handOffFocus();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { remove(); return; }
    toast.dataset.leaving = "";
    toast.addEventListener("transitionend", remove, { once: true });
    setTimeout(remove, 400); // fallback if transitionend never fires
  }
  const start = () => {
    if (!duration || gone) return;
    startedAt = Date.now();
    timer = setTimeout(dismiss, remaining);
  };
  const pause = () => {
    if (!duration || !startedAt) return;
    clearTimeout(timer);
    remaining -= Date.now() - startedAt;
    startedAt = 0;
  };
  const resume = () => {
    if (toast.matches(":hover") || toast.contains(document.activeElement)) return;
    start();
  };

  close.addEventListener("click", dismiss);
  if (actionButton) actionButton.addEventListener("click", () => {
    if (gone) return;
    dismiss();
    if (typeof action.onAction === "function") action.onAction();
  });
  toast.addEventListener("pointerenter", pause);
  toast.addEventListener("pointerleave", resume);
  toast.addEventListener("focusin", (e) => {
    if (e.relatedTarget && !toast.contains(e.relatedTarget)) cameFrom = e.relatedTarget;
    pause();
  });
  toast.addEventListener("focusout", (e) => { if (!toast.contains(e.relatedTarget)) resume(); });
  waiting.push(tryShow);
  showWaiting();

  return dismiss;
}

export function initToasts(root = document) {
  getRegion();
  for (const trigger of root.querySelectorAll("[data-toast-title]")) {
    if (trigger.dataset.kxWired === "true") continue;
    trigger.dataset.kxWired = "true";
    trigger.addEventListener("click", () => {
      const d = trigger.dataset;
      showToast({
        title: d.toastTitle,
        body: d.toastBody,
        tone: d.toastTone,
        duration: d.toastDuration !== undefined ? Number(d.toastDuration) : undefined
      });
    });
  }
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initToasts());
  } else {
    initToasts();
  }
}
