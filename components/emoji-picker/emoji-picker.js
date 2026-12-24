/**
 * Kinetic — Emoji Picker behavior.
 * Fills an empty element with a search field, category buttons and the emoji themselves.
 * It does not open or close anything: put it in a Popover (or any panel) and close that on "kx-emoji-select".
 * Idempotent: safe to re-run after rendering stories.
 *
 * Markup contract:
 *   .kx-emoji-picker[data-kx-emoji-picker][data-common?="👍 🎉 …"][aria-label?]
 *   data-common: what is offered first, separated by spaces. Without it, a few usual reactions.
 *
 * Event (bubbles): kx-emoji-select, detail { emoji, name }
 */
import { EMOJI, emojiName } from "./emoji-data.js";

const ICONS = {
  common: `<svg data-lucide="clock" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`,
  smileys: `<svg data-lucide="face-slightly-smiling" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 10V9"/><path d="M16.472 15a6 6 0 01-8.943 0"/><path d="M9 10V9"/><circle cx="12" cy="12" r="10"/></svg>`,
  people: `<svg data-lucide="hand" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>`,
  nature: `<svg data-lucide="leaf" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 20a10 10 0 0010-10 25.9 25.9 0 00-1.04-7.281 1 1 0 00-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0011 20"/><path d="M2 21a5 5 0 012.911-4.544C7.613 15.212 8.351 15.24 11 13"/></svg>`,
  food: `<svg data-lucide="coffee" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/></svg>`,
  activities: `<svg data-lucide="trophy" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"/><path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"/><path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"/></svg>`,
  travel: `<svg data-lucide="plane" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`,
  objects: `<svg data-lucide="lightbulb" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>`,
  symbols: `<svg data-lucide="heart" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/></svg>`
};
const COMMON = "👍 👎 ❤️ 😄 🎉 👀 🚀 🙏";
let seq = 0;

export function initEmojiPickers(root = document) {
  for (const box of root.querySelectorAll(".kx-emoji-picker[data-kx-emoji-picker]")) {
    if (box.dataset.kxWired === "true") continue;
    box.dataset.kxWired = "true";
    const uid = `kx-emoji-${++seq}`;
    const common = (box.dataset.common || COMMON).split(/\s+/).filter(emojiName);
    const groups = [{ id: "common", name: "Common", emoji: common.map((emoji) => ({ emoji, name: emojiName(emoji) })) }, ...EMOJI];
    const cell = (e) => `<button type="button" class="kx-emoji-picker-emoji" tabindex="-1" data-emoji="${e.emoji}" aria-label="${e.name}" title="${e.name}">${e.emoji}</button>`;
    if (!box.hasAttribute("role")) box.setAttribute("role", "group");
    if (!box.hasAttribute("aria-label") && !box.hasAttribute("aria-labelledby")) box.setAttribute("aria-label", "Emoji");
    box.innerHTML = `<input class="kx-input kx-emoji-picker-search" type="search" placeholder="Search emoji" aria-label="Search emoji" aria-controls="${uid}" autocomplete="off" />
      <div class="kx-emoji-picker-groups" role="group" aria-label="Go to">${groups.map((g) => `<button type="button" data-group="${g.id}" aria-label="${g.name}" title="${g.name}">${ICONS[g.id]}</button>`).join("")}</div>
      <div class="kx-emoji-picker-list" id="${uid}">${groups.map((g) => `<section role="group" aria-labelledby="${uid}-${g.id}" data-group="${g.id}"><h3 id="${uid}-${g.id}">${g.name}</h3><div>${g.emoji.map(cell).join("")}</div></section>`).join("")}
        <section role="group" aria-label="Found" data-found hidden><div></div></section></div>
      <p class="kx-emoji-picker-status" role="status"></p>`;

    const search = box.querySelector(".kx-emoji-picker-search"), list = box.querySelector(".kx-emoji-picker-list"), nav = box.querySelector(".kx-emoji-picker-groups");
    const found = list.querySelector("[data-found]"), sections = [...list.querySelectorAll("section[data-group]")], status = box.querySelector(".kx-emoji-picker-status");
    const shown = () => [...list.querySelectorAll("section:not([hidden]) .kx-emoji-picker-emoji")];

    /* One Tab stop in the emoji: the last one that had the focus, or the first. */
    let stop = null;
    function rove(to) { if (stop) stop.tabIndex = -1; stop = to ?? null; if (stop) stop.tabIndex = 0; }

    function filter() {
      const q = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const hits = q.length ? EMOJI.flatMap((g) => g.emoji).filter((e) => q.every((w) => e.words.split(/[\s-]+/).some((x) => x.startsWith(w)) || e.emoji === w)).sort((a, b) => (b.name.toLowerCase() === q.join(" ")) - (a.name.toLowerCase() === q.join(" "))) : []; // the one with exactly that name first
      for (const s of sections) s.hidden = q.length > 0;
      nav.hidden = q.length > 0; found.hidden = !hits.length; found.lastElementChild.innerHTML = hits.map(cell).join("");
      status.textContent = !q.length ? "" : hits.length ? `${hits.length} found` : "No emoji found";
      status.toggleAttribute("data-none", q.length > 0 && !hits.length);
      list.scrollTop = 0; rove(shown()[0]); current();
    }
    function current() {
      const top = list.getBoundingClientRect().top + 8, at = sections.findLast((s) => s.getBoundingClientRect().top <= top) ?? sections[0];
      for (const b of nav.children) b.setAttribute("aria-pressed", String(b.dataset.group === at.dataset.group));
    }
    const choose = (b) => box.dispatchEvent(new CustomEvent("kx-emoji-select", { bubbles: true, detail: { emoji: b.dataset.emoji, name: b.getAttribute("aria-label") } }));

    search.addEventListener("input", filter);
    list.addEventListener("scroll", current);
    list.addEventListener("click", (e) => { const b = e.target.closest(".kx-emoji-picker-emoji"); if (b) choose(b); });
    list.addEventListener("focusin", (e) => { if (e.target.matches(".kx-emoji-picker-emoji")) rove(e.target); });
    nav.addEventListener("click", (e) => {
      const b = e.target.closest("[data-group]"); if (!b) return;
      list.scrollTop += sections.find((s) => s.dataset.group === b.dataset.group).getBoundingClientRect().top - list.getBoundingClientRect().top;
    });
    box.addEventListener("keydown", (e) => {
      if (e.isComposing) return;
      if (e.target === search) {
        if (e.key === "ArrowDown") { e.preventDefault(); stop?.focus(); }
        else if (e.key === "Enter") { e.preventDefault(); if (search.value.trim() && shown()[0]) choose(shown()[0]); }
        else if (e.key === "Escape" && search.value) { e.preventDefault(); e.stopPropagation(); search.value = ""; filter(); }
        return;
      }
      if (!e.target.matches(".kx-emoji-picker-emoji")) return;
      const all = shown(), i = all.indexOf(e.target); let to;
      if (e.key === "ArrowRight") to = all[i + 1];
      else if (e.key === "ArrowLeft") to = all[i - 1];
      else if (e.key === "Home") to = all[0];
      else if (e.key === "End") to = all.at(-1);
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { // the nearest one in the next row, also across categories
        const { left, top } = e.target.getBoundingClientRect(), down = e.key === "ArrowDown", rows = all.map((b) => [b, b.getBoundingClientRect()]).filter(([, r]) => down ? r.top > top + 4 : r.top < top - 4);
        const y = rows.length && (down ? rows[0] : rows.at(-1))[1].top;
        to = rows.filter(([, r]) => Math.abs(r.top - y) < 4).sort(([, a], [, b]) => Math.abs(a.left - left) - Math.abs(b.left - left))[0]?.[0];
        if (!to && !down) to = search;
      } else return;
      e.preventDefault(); to?.focus();
    });
    box.addEventListener("kx-emoji-reset", () => { search.value = ""; filter(); });
    filter();
  }
}

/**
 * Call when its panel opens: empties the search and takes the focus, to the search field,
 * or on a touch screen to the first emoji, so the keyboard does not cover them.
 */
export function openEmojiPicker(box) {
  box.dispatchEvent(new CustomEvent("kx-emoji-reset"));
  box.querySelector(matchMedia("(pointer: coarse)").matches ? ".kx-emoji-picker-emoji[tabindex='0']" : ".kx-emoji-picker-search").focus({ preventScroll: true });
}

export { emojiName };

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initEmojiPickers());
  } else {
    initEmojiPickers();
  }
}
