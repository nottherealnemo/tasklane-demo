/**
 * Kinetic — Status Icon.
 * Where a piece of work is, as an icon with its own shape and colour. Always next to the status in words: the icon itself is hidden from assistive tech.
 *
 *   statusIcon("progress")   the markup, as a string. "todo", "progress", "review" or "done".
 */
const ICONS = {
  todo: `<svg class="kx-status-icon" data-status="todo" data-lucide="circle" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/></svg>`,
  progress: `<svg class="kx-status-icon" data-status="progress" data-lucide="contrast" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><path d="M12 18a6 6 0 0 0 0-12v12z"/></svg>`,
  review: `<svg class="kx-status-icon" data-status="review" data-lucide="eye" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>`,
  done: `<svg class="kx-status-icon" data-status="done" data-lucide="circle-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/></svg>`
};

export function statusIcon(status) {
  if (!Object.hasOwn(ICONS, status)) throw new Error(`Unknown status: ${status}`);
  return ICONS[status];
}
