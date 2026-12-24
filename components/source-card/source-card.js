/**
 * Kinetic — Source Card.
 * createSourceList(sources, { label }) makes the cards a reply was based on, from data:
 *   { title, href, meta, kind }   kind: "task" (default), "project" or "file"
 * Titles are written as text. A source without a safe address (see safeLink in chat-message.js) is shown but is not a link.
 * Leave out what the person may not open: a title alone can give away something private.
 */
import { safeLink } from "../chat-message/chat-message.js";

const ICONS = {
  task: '<svg data-lucide="square-check-big" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 10.656V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12.344"/><path d="m9 11 3 3L22 4"/></svg>',
  project: '<svg data-lucide="folder" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>',
  file: '<svg data-lucide="file" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/></svg>'
};
export function createSourceList(sources, { label = "Sources" } = {}) {
  const list = document.createElement("ul"); list.className = "kx-source-list"; list.setAttribute("role", "list"); list.setAttribute("aria-label", label);
  list.dataset.announce = `${label}: ${sources.length}`;
  for (const { title, href, meta, kind } of sources) {
    const url = href && safeLink(href), item = document.createElement("li"), card = document.createElement(url ? "a" : "span");
    card.className = "kx-source-card"; if (url) card.href = url.href;
    if (url && url.origin !== location.origin) { card.target = "_blank"; card.rel = "noopener noreferrer"; }
    card.innerHTML = `${Object.hasOwn(ICONS, kind ?? "") ? ICONS[kind] : ICONS.task}<span class="kx-source-card-text"><span class="kx-source-card-title"></span></span>`;
    card.querySelector(".kx-source-card-title").textContent = title;
    if (meta) { const m = document.createElement("span"); m.className = "kx-source-card-meta"; m.textContent = meta; card.lastElementChild.append(m); }
    item.append(card); list.append(item);
  }
  return list;
}
