/**
 * Kinetic — Image Viewer behavior.
 * Shows the images of a group large, one at a time, in a modal <dialog> it makes itself.
 * Idempotent: safe to re-run after rendering stories.
 *
 * Markup contract:
 *   [data-kx-image-viewer]              the group: Previous and Next stay inside it
 *     a[href] > img[alt]                an image. href: the full-size one. data-name?: its file name, for the caption and Download
 *   Without JavaScript the link simply opens the image.
 *   From code: openImageViewer([{ src, alt, name }], index, opener).
 *
 * Only http, https, blob and same-page image addresses are shown; anything else is left out.
 */
let dialog = null, images = [], at = 0, opener = null;

const safe = (src) => { try { return ["http:", "https:", "blob:"].includes(new URL(src, document.baseURI).protocol); } catch { return false; } };

function build() {
  dialog = document.createElement("dialog");
  dialog.className = "kx-image-viewer";
  dialog.setAttribute("aria-label", "Image");
  dialog.innerHTML = `<div class="kx-image-viewer-bar">
      <p class="kx-image-viewer-caption" aria-live="polite"><span class="kx-image-viewer-name"></span> <span class="kx-image-viewer-count"></span></p>
      <button type="button" data-view="zoom" aria-pressed="false" aria-label="Actual size" title="Actual size"><svg data-lucide="zoom-in" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/></svg></button>
      <a data-view="download" aria-label="Download" title="Download"><svg data-lucide="download" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></svg></a>
      <button type="button" data-view="close" aria-label="Close" title="Close"><svg data-lucide="x" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
    </div>
    <div class="kx-image-viewer-stage" tabindex="-1"><img alt="" /><p class="kx-image-viewer-error" role="alert" hidden>This image can’t be shown.</p></div>
    <button type="button" class="kx-image-viewer-step" data-view="previous" aria-label="Previous image" title="Previous image"><svg data-lucide="chevron-left" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m15 18-6-6 6-6"/></svg></button>
    <button type="button" class="kx-image-viewer-step" data-view="next" aria-label="Next image" title="Next image"><svg data-lucide="chevron-right" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m9 18 6-6-6-6"/></svg></button>`;
  document.body.append(dialog);
  const img = dialog.querySelector("img"), stage = dialog.querySelector(".kx-image-viewer-stage");
  img.addEventListener("load", fit);
  img.addEventListener("error", () => { img.hidden = true; dialog.querySelector(".kx-image-viewer-error").hidden = false; });
  addEventListener("resize", () => { if (dialog.open) fit(); });
  dialog.addEventListener("click", (e) => {
    const act = e.target.closest("[data-view]")?.dataset.view;
    if (act === "previous") show(at - 1);
    else if (act === "next") show(at + 1);
    else if (act === "zoom" || e.target === img && !dialog.querySelector("[data-view='zoom']").disabled) zoom(!("actual" in dialog.dataset));
    else if (act === "close" || e.target === stage || e.target === dialog) dialog.close();
  });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "Tab") { // stay inside, also in an iframe
      const all = [...dialog.querySelectorAll("button:not([hidden], :disabled), a[href]")], edge = e.shiftKey ? all[0] : all.at(-1);
      if (document.activeElement === edge || !all.includes(document.activeElement)) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); }
      return;
    }
    if (images.length < 2 || "actual" in dialog.dataset || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return; // at actual size the arrows scroll
    e.preventDefault(); show(e.key === "Home" ? 0 : e.key === "End" ? images.length - 1 : at + (e.key === "ArrowRight" ? 1 : -1));
  });
  dialog.addEventListener("close", () => { img.removeAttribute("src"); images = []; opener?.focus?.({ preventScroll: true }); opener = null; });
}

/* Actual size only means something for an image that had to be made smaller. */
function fit() {
  const img = dialog.querySelector("img"), button = dialog.querySelector("[data-view='zoom']");
  if ("actual" in dialog.dataset) return;
  button.disabled = img.naturalWidth <= img.clientWidth + 1;
  dialog.toggleAttribute("data-smaller", !button.disabled);
}
function zoom(on) {
  const stage = dialog.querySelector(".kx-image-viewer-stage");
  dialog.toggleAttribute("data-actual", on);
  dialog.querySelector("[data-view='zoom']").setAttribute("aria-pressed", String(on));
  if (on) stage.scrollTo((stage.scrollWidth - stage.clientWidth) / 2, (stage.scrollHeight - stage.clientHeight) / 2);
}
function show(i) {
  at = (i + images.length) % images.length;
  const { src, alt, name } = images[at], img = dialog.querySelector("img"), link = dialog.querySelector("a");
  zoom(false); img.hidden = false; dialog.querySelector(".kx-image-viewer-error").hidden = true;
  img.src = src; img.alt = alt || name || "";
  dialog.querySelector(".kx-image-viewer-name").textContent = name || alt || "Image";
  dialog.querySelector(".kx-image-viewer-count").textContent = images.length > 1 ? `${at + 1} of ${images.length}` : "";
  link.href = src; link.download = name || "";
  for (const b of dialog.querySelectorAll(".kx-image-viewer-step")) b.hidden = images.length < 2;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" });
}

/** Open the viewer. list: [{ src, alt, name }]. opener: gets the focus back on close; the focused element if left out. */
export function openImageViewer(list, index = 0, from = document.activeElement) {
  const first = list[index]; images = list.filter((i) => safe(i.src)); if (!images.length) return;
  if (!dialog) build();
  opener = from; dialog.showModal(); show(Math.max(0, images.indexOf(first))); dialog.querySelector("[data-view='close']").focus();
}

export function initImageViewers(root = document) {
  for (const group of root.querySelectorAll("[data-kx-image-viewer]")) {
    if (group.dataset.kxWired === "true") continue;
    group.dataset.kxWired = "true";
    group.addEventListener("click", (e) => {
      const link = e.target.closest("a[href]");
      if (!link?.querySelector("img") || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      const all = [...group.querySelectorAll("a[href]")].filter((a) => a.querySelector("img"));
      openImageViewer(all.map((a) => ({ src: a.href, alt: a.querySelector("img").alt, name: a.dataset.name })), all.indexOf(link), link);
    });
  }
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initImageViewers());
  } else {
    initImageViewers();
  }
}
