/**
 * Kinetic — Hover Card behavior.
 * Opens after hover-card.openDelay on mouse hover, at once on keyboard focus.
 * Idempotent: safe to re-run after rendering stories.
 *
 * Markup contract:
 *   .kx-hover-card-wrap
 *     > a.kx-hover-card-trigger[href][aria-describedby=<id of a short text in the card>]
 *     > span.kx-hover-card[hidden]     (spans, so it is valid inside a paragraph)
 *
 * Focus never moves by itself: the card follows its link in the DOM, so Tab
 * reaches any link inside it. Escape closes the card (and returns focus to the
 * link if it was inside). Touch never opens it: a tap follows the link.
 * Opening and closing dispatch "kx-hover-card-toggle" on the card, detail { open }.
 */
export function initHoverCards(root = document) {
  for (const wrap of root.querySelectorAll(".kx-hover-card-wrap")) {
    if (wrap.dataset.kxWired === "true") continue;
    const trigger = wrap.querySelector(":scope > .kx-hover-card-trigger");
    const card = wrap.querySelector(":scope > .kx-hover-card");
    if (!trigger || !card) continue;
    wrap.dataset.kxWired = "true";

    const token = (name) => parseFloat(getComputedStyle(wrap).getPropertyValue(`--kx-hover-card-${name}`));
    let timer = 0;

    /** Show the card, flipped and shifted to stay inside the viewport. */
    function place() {
      const { clientWidth: vw, clientHeight: vh } = document.documentElement;
      const inset = token("viewport-inset");
      const t = trigger.getBoundingClientRect(), base = wrap.getBoundingClientRect().left;
      // Measured at the left edge, never where it would overflow: on phones even a
      // moment of overflow widens the viewport, and it stays widened.
      card.style.setProperty("--kx-hover-card-shift", `${inset - base}px`);
      card.hidden = false;
      const left = Math.max(inset, Math.min(base, vw - inset - card.offsetWidth));
      card.style.setProperty("--kx-hover-card-shift", `${Math.round(left - base)}px`);
      const needed = card.offsetHeight + token("offset") + inset;
      if (t.bottom + needed > vh && t.top >= needed) card.setAttribute("data-side", "top");
      else card.removeAttribute("data-side");
    }

    function toggle(open) {
      clearTimeout(timer);
      if (open === !card.hidden) return;
      if (open) place(); else card.hidden = true;
      card.dispatchEvent(new CustomEvent("kx-hover-card-toggle", { bubbles: true, detail: { open } }));
    }
    const later = (open, delay) => { clearTimeout(timer); timer = setTimeout(() => toggle(open), delay); };

    wrap.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") later(true, token("openDelay")); });
    wrap.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "touch") return;
      if (wrap.querySelector(":focus-visible")) clearTimeout(timer);
      else later(false, token("closeDelay"));
    });
    wrap.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) toggle(true); });
    wrap.addEventListener("focusout", (e) => { if (!wrap.contains(e.relatedTarget)) toggle(false); });
    // On document, so Escape also works while hovering with focus elsewhere.
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      clearTimeout(timer);
      if (card.hidden) return;
      if (card.contains(document.activeElement)) trigger.focus();
      toggle(false);
    });
    addEventListener("resize", () => { if (!card.hidden) place(); });
  }
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initHoverCards());
  } else {
    initHoverCards();
  }
}
