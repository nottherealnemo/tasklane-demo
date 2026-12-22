/**
 * Kinetic — Slider behavior. The inputs are native <input type="range">, so
 * keyboard (arrows, Page Up / Down, Home / End), touch drag and screen reader
 * support come from the browser. This script keeps the visible value, the
 * spoken value (aria-valuetext) and the filled track in step, and stops the
 * two thumbs of a range from crossing. Idempotent.
 *
 * Markup contract:
 *   .kx-slider[data-kx-slider][data-range?][data-prefix?][data-unit?]
 *     > .kx-slider-head > .kx-slider-label + output.kx-slider-value
 *     > .kx-slider-control > input.kx-slider-input[type=range]   (two, data-thumb="min" / "max", with data-range)
 *     > .kx-slider-scale (optional, aria-hidden)
 *
 * On change (release / key press) dispatches "kx-slider-change" on the root,
 * detail { value } for one thumb or { min, max } for a range.
 */
export function initSliders(root = document) {
  for (const slider of root.querySelectorAll(".kx-slider[data-kx-slider]")) {
    if (slider.dataset.kxWired === "true") continue;
    const control = slider.querySelector(".kx-slider-control");
    const inputs = Array.from(slider.querySelectorAll(".kx-slider-input"));
    if (!control || !inputs.length) continue;
    slider.dataset.kxWired = "true";

    const range = slider.hasAttribute("data-range") && inputs.length === 2;
    const [lo, hi] = range
      ? [inputs.find((i) => i.dataset.thumb === "min") ?? inputs[0], inputs.find((i) => i.dataset.thumb === "max") ?? inputs[1]]
      : [null, inputs[0]];
    const output = slider.querySelector(".kx-slider-value");
    const fmt = (v) => `${slider.dataset.prefix ?? ""}${Number(v).toLocaleString("en-US")}${slider.dataset.unit ?? ""}`;
    const min = Number(hi.min || 0), max = Number(hi.max || 100);
    const frac = (v) => (max > min ? (Number(v) - min) / (max - min) : 0);

    function update(moved) {
      if (range) {
        const step = Number(hi.step) || 1;
        // Keep at least one step between the thumbs; the thumb being moved gives way.
        if (Number(lo.value) > Number(hi.value) - step) {
          if (moved === hi) hi.value = Math.min(max, Number(lo.value) + step);
          else lo.value = Math.max(min, Number(hi.value) - step);
        }
        if (moved) { lo.toggleAttribute("data-top", moved === lo); hi.toggleAttribute("data-top", moved === hi); }
        // A min thumb pushed to the top end must stay grabbable.
        if (Number(lo.value) >= max - step) { lo.setAttribute("data-top", ""); hi.removeAttribute("data-top"); }
        lo.setAttribute("aria-valuetext", fmt(lo.value));
        hi.setAttribute("aria-valuetext", fmt(hi.value));
        control.style.setProperty("--kx-slider-from-n", frac(lo.value).toFixed(4));
        if (output) output.textContent = `${fmt(lo.value)} – ${fmt(hi.value)}`;
      } else {
        hi.setAttribute("aria-valuetext", fmt(hi.value));
        control.style.setProperty("--kx-slider-from-n", "0");
        if (output) output.textContent = fmt(hi.value);
      }
      control.style.setProperty("--kx-slider-to-n", frac(hi.value).toFixed(4));
    }

    for (const input of inputs) {
      input.addEventListener("input", () => update(input));
      input.addEventListener("change", () => {
        update(input);
        slider.dispatchEvent(new CustomEvent("kx-slider-change", {
          bubbles: true,
          detail: range ? { min: Number(lo.value), max: Number(hi.value) } : { value: Number(hi.value) }
        }));
      });
    }
    update(null);
  }
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initSliders());
  } else {
    initSliders();
  }
}
