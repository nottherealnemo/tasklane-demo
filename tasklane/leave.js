/* Going to another page: the old content fades, then the next page's content arrives (.scroll in the styles). The navigation is not part of
   that, so it stays on top, still and in use: a second click on the way simply goes there instead. The script in the head of each page is the other half. */
/* The next page is asked for while a mouse rests on its link, or from the press on, so it is often here before the old content has gone. A browser that does not know this asks on the click. */
document.head.append(Object.assign(document.createElement("script"), { type: "speculationrules", textContent: JSON.stringify({ prefetch: [{ where: { selector_matches: ".nav a" }, eagerness: "moderate" }] }) }));
/* The next page gets the font from this one, as its file can come after the first picture and the letters would change. Read once for each tab, from the browser's own copy; without room for it the file does it alone. */
const keepFonts = async () => {
  const kept = JSON.parse(sessionStorage.getItem("tasklane.fonts")) || [], faces = [...document.fonts]; // the ones from the styles first, in their order
  const come = [...document.styleSheets].flatMap(s => [...s.cssRules].filter(r => r instanceof CSSFontFaceRule)).map((rule, i) => ({ rule, face: faces[i] }))
    .filter(({ face }) => face.status === "loaded" && !kept.some(k => k.unicodeRange === face.unicodeRange));
  if (!come.length) return;
  const more = await Promise.all(come.map(async ({ rule, face: { weight, unicodeRange } }) => {
    const file = await fetch(new URL(rule.style.getPropertyValue("src").match(/url\("(.+?)"\)/)[1], rule.parentStyleSheet.href), { cache: "force-cache" });
    if (!file.ok) throw file;
    return { weight, unicodeRange, data: btoa(Array.from(new Uint8Array(await file.arrayBuffer()), b => String.fromCharCode(b)).join("")) };
  }));
  sessionStorage.setItem("tasklane.fonts", JSON.stringify([...kept, ...more]));
};
document.fonts.ready.then(keepFonts).catch(() => {});
let going = null, fade = null, sent = false, held;
const stay = () => { fade?.cancel(); going = fade = null; sent = false; };
export function leave(url) {
  const to = going = new URL(url, location).href; if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) { location.href = to; return; }
  fade ??= document.querySelector(".scroll").animate({ opacity: 0 }, { duration: 90, fill: "forwards" });
  fade.finished.then(() => { if (going === to) { sent = true; location.href = to; setTimeout(stay, 3000); } }, () => {}); // if the page never comes, this one is still here
}
const href = a => a?.href.replace(/#top$/, ""); // the Overview's link to itself is the other pages' link to it
export const plainClick = e => !(e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey); // not one that asks for a new tab or window
const plain = e => !(e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey);
addEventListener("click", e => {
  const a = e.target.closest?.("a[href]"); if (!a || !plain(e) || a.target || a.origin !== location.origin) return;
  if (a.pathname === location.pathname && a.hash) {
    if (!going) return;
    const late = sent; stay(); if (late) { stop(); going = a.href; setTimeout(() => { if (going === a.href) going = null; }, 1000); } // the other page may already be on its way in
    return;
  }
  e.preventDefault(); leave(a.href);
});
addEventListener("pointerdown", e => held = href(e.target.closest?.(".nav a")) || "", true);
for (const type of ["pointerup", "pointercancel"]) addEventListener(type, () => held = undefined, true);
addEventListener("pointerdown", e => { // on the way the press is enough: this page can be gone before the button is let go
  const a = going && plain(e) && e.target.closest?.(".nav a"); if (a && a.pathname !== location.pathname) leave(a.href);
});
addEventListener("pagehide", () => {
  sessionStorage.setItem("tasklane.tabs", document.querySelector(".nav").scrollLeft); // where the tab bar of a phone stood
  sessionStorage.setItem("tasklane.tab-widths", JSON.stringify(matchMedia("(width < 30em)").matches ? [...document.querySelectorAll(".nav a")].map(a => a.getBoundingClientRect().width) : [])); // and how wide each tab was
  if (!going) return;
  const region = document.querySelector(".kx-toast-region:has(.kx-toast-action)")?.cloneNode(true);
  if (region) { for (const t of [...region.children]) if (t.querySelector(".kx-toast-action") && !("leaving" in t.dataset)) t.style.animation = "none"; else t.remove(); sessionStorage.setItem("tasklane.toasts", region.outerHTML); } // so it is there from the first frame
  sessionStorage.setItem("tasklane.leaving", JSON.stringify({ to: going, held, links: [...document.querySelectorAll(".nav a")].map(a => { const r = a.getBoundingClientRect(); return [href(a), r.left, r.top, r.right, r.bottom]; }) }));
});
