/* Going to another page: its frame, the header and layout with skeletons (frame.css), shows from the click on, until its content is there. The navigation is not
   part of that, so it stays on top, still and in use: a second click on the way simply goes there instead. The script in the head of each page is the other half. */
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
const href = a => a?.href.replace(/#top$/, ""); // the Overview's link to itself is the other pages' link to it
/* Every page is loaded ahead once this one is: first the pages, for their frames, which this tab keeps, then their styles and scripts, which the browser keeps.
   The server says a file is good for ten minutes. After eight, while the page is looked at, each is asked for again, and the answer is mostly "not changed", without the file.
   So a click seldom waits for the network, in any browser. Who asked the browser to save data gets the frames only. */
const FRAMES = "tasklane.frames", FRESH = 8 * 60e3, kept = JSON.parse(sessionStorage.getItem(FRAMES)) || { at: 0, frames: {} }; let loading = false;
async function loadAhead() {
  if (loading || document.hidden || Date.now() - kept.at < FRESH) return;
  loading = true; const asked = Date.now(), files = new Set(), ask = async url => { const r = await fetch(url, { cache: kept.at ? "no-cache" : "default", priority: "low" }); if (!r.ok) throw r; return r.text(); };
  const keep = () => { try { sessionStorage.setItem(FRAMES, JSON.stringify(kept)); } catch {} }; // no room: this page still has them
  try {
    const pages = [...document.querySelectorAll(".nav a")].map(href).concat(["settings.html", "profile.html", "meeting.html", "task.html"].map(p => new URL(p, location).href));
    await Promise.all(pages.map(async url => {
      url = url.split(/[?#]/)[0]; const page = new DOMParser().parseFromString(await ask(url), "text/html"); kept.frames[new URL(url).pathname] = page.querySelector(".frame").innerHTML;
      for (const l of page.querySelectorAll('link[rel="stylesheet"], link[rel="modulepreload"]')) files.add(new URL(l.getAttribute("href"), url).href);
    }));
    keep(); if (!navigator.connection?.saveData) await Promise.all([...files].map(ask));
    kept.at = asked; keep();
  } catch {} // offline, or this page is being left: the next one goes on with it
  loading = false;
}
if (document.readyState === "complete") loadAhead(); else addEventListener("load", loadAhead);
addEventListener("visibilitychange", loadAhead); setInterval(loadAhead, 60e3);
let going = null, fade = null, sent = false, held, current = null;
const root = document.documentElement, mark = a => { document.querySelector(".nav [aria-current]")?.removeAttribute("aria-current"); a?.setAttribute("aria-current", "page"); };
const stay = () => { if ("waiting" in root.dataset) { delete root.dataset.waiting; mark(current); } fade?.cancel(); going = fade = null; sent = false; };
addEventListener("pageshow", e => { if (!e.persisted) return; stay(); for (const a of document.querySelector(".frame").getAnimations()) a.finish(); }); // back to this page as it was left: its content is there already
export function leave(url) {
  const to = going = new URL(url, location).href, { pathname } = new URL(to), frame = kept.frames[pathname], go = () => { if (going === to) { sent = true; location.href = to; setTimeout(stay, 3000); } }; // if the page never comes, this one is still here
  if (frame && !document.hidden) {
    if (!("waiting" in root.dataset)) current = document.querySelector(".nav [aria-current]");
    document.querySelector(".frame").innerHTML = frame; root.dataset.waiting = "";
    const tab = [...document.querySelectorAll(".nav a")].find(a => new URL(href(a)).pathname === pathname); if (tab) mark(tab);
    requestAnimationFrame(() => setTimeout(go)); return; // as soon as the frame is on the screen
  }
  if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) { location.href = to; return; }
  fade ??= document.querySelector(".scroll").animate({ opacity: 0 }, { duration: 90, fill: "forwards" });
  fade.finished.then(go, () => {});
}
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
  sessionStorage.setItem("tasklane.side", document.getElementById("side").scrollTop); // and the sidebar of a low window
  sessionStorage.setItem("tasklane.tab-widths", JSON.stringify(matchMedia("(width < 30em)").matches ? [...document.querySelectorAll(".nav a")].map(a => a.getBoundingClientRect().width) : [])); // and how wide each tab was
  if (!going) return;
  const region = document.querySelector(".kx-toast-region:has(.kx-toast-action)")?.cloneNode(true);
  if (region) { for (const t of [...region.children]) if (t.querySelector(".kx-toast-action") && !("leaving" in t.dataset)) t.style.animation = "none"; else t.remove(); sessionStorage.setItem("tasklane.toasts", region.outerHTML); } // so it is there from the first frame
  sessionStorage.setItem("tasklane.leaving", JSON.stringify({ to: going, held, links: [...document.querySelectorAll(".nav a")].map(a => { const r = a.getBoundingClientRect(); return [href(a), r.left, r.top, r.right, r.bottom]; }) }));
});
