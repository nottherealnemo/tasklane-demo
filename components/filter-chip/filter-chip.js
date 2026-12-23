/**
 * Kinetic — Filter Chip behavior. Idempotent.
 *
 * Markup contract:
 *   .kx-chip-group[data-kx-filter-chips][role=group][aria-label][data-overflow?="scroll"]
 *     > button.kx-chip[type=button][aria-pressed][data-value][aria-disabled?]
 *         > span.kx-chip-label + span.kx-chip-count (optional)
 *     > button.kx-chip-clear[data-chip-clear] (optional; shown while any chip is pressed)
 *
 * Each chip is a toggle button. Left / Right / Home / End move between chips.
 * Chips with aria-disabled="true" (e.g. a zero count) stay focusable but do
 * not toggle. Changes dispatch "kx-chip-change" on the group,
 * detail { value, pressed, values } (values = every pressed chip, in order).
 */
export function initFilterChips(root = document) {
  for (const group of root.querySelectorAll(".kx-chip-group[data-kx-filter-chips]")) {
    if (group.dataset.kxWired === "true") continue;
    group.dataset.kxWired = "true";

    const chips = () => Array.from(group.querySelectorAll(".kx-chip"));
    const clear = group.querySelector("[data-chip-clear]");
    const values = () => chips().filter((c) => c.getAttribute("aria-pressed") === "true").map((c) => c.dataset.value);
    const sync = () => { if (clear) clear.hidden = values().length === 0; };

    function emit(value, pressed) {
      sync();
      group.dispatchEvent(new CustomEvent("kx-chip-change", { bubbles: true, detail: { value, pressed, values: values() } }));
    }

    group.addEventListener("click", (e) => {
      const chip = e.target.closest(".kx-chip");
      if (chip && group.contains(chip)) {
        if (chip.getAttribute("aria-disabled") === "true") return;
        const pressed = chip.getAttribute("aria-pressed") !== "true";
        chip.setAttribute("aria-pressed", String(pressed));
        emit(chip.dataset.value, pressed);
        return;
      }
      if (clear && e.target.closest("[data-chip-clear]") === clear) {
        for (const c of chips()) c.setAttribute("aria-pressed", "false");
        // The Clear button hides itself; keep focus in the group.
        chips()[0]?.focus();
        emit(null, false);
      }
    });

    group.addEventListener("keydown", (e) => {
      const all = chips();
      const i = all.indexOf(e.target);
      if (i < 0) return;
      const to = e.key === "ArrowRight" ? all[(i + 1) % all.length]
               : e.key === "ArrowLeft"  ? all[(i - 1 + all.length) % all.length]
               : e.key === "Home" ? all[0] : e.key === "End" ? all[all.length - 1] : null;
      if (to) { e.preventDefault(); to.focus(); to.scrollIntoView({ block: "nearest", inline: "nearest" }); }
    });

    // App code: set the pressed chips at once; see setChips().
    group.addEventListener("kx-chips-set", (e) => {
      for (const c of chips()) c.setAttribute("aria-pressed", String(e.detail.values.includes(c.dataset.value)));
      emit(null, false);
    });

    sync();
  }
}

/** Press exactly the chips whose data-value is in values (others are released). Fires kx-chip-change. */
export function setChips(group, values = []) {
  group?.dispatchEvent(new CustomEvent("kx-chips-set", { detail: { values } }));
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initFilterChips());
  } else {
    initFilterChips();
  }
}
