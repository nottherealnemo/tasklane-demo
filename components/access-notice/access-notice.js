/**
 * Kinetic — Access Notice.
 * createAccessNotice({ title, body, actions }) says that the person's role does not allow something, and what they can do.
 * actions: elements such as a .kx-btn that asks for access. Never name what is hidden: say the area, not the task.
 */
const LOCK = '<svg data-lucide="lock" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
export function createAccessNotice({ title = "You do not have access to this", body = "", actions = [] } = {}) {
  const el = document.createElement("div"); el.className = "kx-access-notice"; el.setAttribute("role", "note"); el.dataset.announce = [title, body].filter(Boolean).join(". ");
  el.innerHTML = `${LOCK}<div class="kx-access-notice-text"><p class="kx-access-notice-title"></p></div>`;
  const text = el.lastElementChild; text.firstElementChild.textContent = title;
  if (body) { const p = document.createElement("p"); p.className = "kx-access-notice-body"; p.textContent = body; text.append(p); }
  if (actions.length) { const row = document.createElement("div"); row.className = "kx-access-notice-actions"; row.append(...actions); text.append(row); }
  return el;
}
