/* The toast of a change, with Undo. One that is up when the page changes comes along with its remaining time (data.js keeps it). */
import { showToast } from "../components/toast/toast.js";
import { undos, revert } from "./data.js";
const TIME = 10000, SHORT = 5000, waiting = [], seated = new WeakSet(), region = () => document.querySelector(".kx-toast-region");
region()?.replaceChildren(); // only a picture of them until now (leave.js)
new ResizeObserver(([{ target }]) => document.documentElement.style.setProperty("--toasts", `${target.offsetHeight}px`)).observe(region()); // for [data-toast-room] in shell.css
let watch = null;
function seat() { // a toast can wait for room first: its entry gets it, and its time starts, when it is put up
  for (const t of region().children) {
    const i = seated.has(t) || !t.querySelector(".kx-toast-action") ? -1 : waiting.findIndex(w => w.entry.text === t.querySelector(".kx-toast-title").textContent); if (i < 0) continue;
    const [{ entry, left }] = waiting.splice(i, 1), end = Date.now() + left; seated.add(t); if (left < TIME) t.style.animation = "none"; // it was already up on the page before
    entry.left = () => t.isConnected && !("leaving" in t.dataset) ? Math.max(SHORT, end - Date.now()) : 0; // no less than any toast gets: reading it may have paused it
  }
}
/* A change that was just made, on any page. what: the note from data.js of what to take back. about: only the newest change to a thing offers Undo in a toast. redraw: shows it was taken back. */
export function undoable(text, what, about, redraw) {
  const entry = { text, what, about, run() { const i = undos.indexOf(entry); if (i < 0) return; undos.splice(i, 1); revert(what); redraw(); showToast({ title: `Undone: ${text}` }); } };
  for (const o of undos) if (o.about === about) o.dismiss(); undos.push(entry); offer(entry);
}
export function offer(entry, left = TIME) {
  const place = { entry, left }; waiting.push(place);
  const hide = showToast({ title: entry.text, duration: left, action: { label: "Undo", onAction: () => entry.run() } });
  entry.dismiss = () => { const i = waiting.indexOf(place); if (i >= 0) waiting.splice(i, 1); hide(); };
  watch ??= new MutationObserver(seat); watch.observe(region(), { childList: true }); seat();
}
