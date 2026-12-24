/* A person's name, wherever Tasklane shows one: a link to their profile with a Kinetic Hover Card, for a mouse or the keyboard. A tap goes straight there.
   A page can show hundreds of names, so a card is only made once its name is pointed at or focused. Names are often inside something that scrolls
   or cuts off what sticks out, so an open card is put above everything (popover), next to its name. */
import { initHoverCards } from "../components/hover-card/hover-card.js";
import { statusIcon } from "../components/status-icon/status-icon.js";
import { ME, esc, people, team, av, tasks, isDone, isLate, comments, STATUS } from "./data.js";
import { plain } from "./rich.js";
import { badges } from "./depts.js";

/* html: what is shown, if not just the name. more: attributes of the link. */
export const name = (id, html = esc(people[id][0]), more = "") => `<span class="kx-hover-card-wrap"><a class="kx-hover-card-trigger person" href="profile.html?person=${id}" data-person="${id}" draggable="false" ${more}>${html}</a></span>`;
export const pic = (id, size) => av(id, size).replace(/ title="[^"]*"/, ' aria-hidden="true"'); // next to the name, or in a link with a card
export const member = id => `${pic(id)}<span class="member"><span>${esc(people[id][0])}${id === ME ? " (you)" : ""}</span> ${badges(id)}</span>`; // someone to pick from a list
export const names = ids => ids.map(id => name(id)).join(", ");

/* The address of a task, by its number. What opens it in place is a link to there all the same, so it can be opened in a new tab. */
export const taskPage = id => `task.html?task=${tasks.find(t => t.id === id).key}`;

/* A line of the Activity, with the names in it as links and a status it ends with next to its icon. but: a person whose own page it is on. */
export const told = (f, but) => f.text.replace(/<b(?: data-at="(\w+)")?>(.*?)<\/b>/g, (all, at, said) => { const id = at || f.who; return `<b>${id === but ? said : name(id, id === ME ? said : undefined)}</b>`; })
  .replace(/(?<=moved a task to |marked a task as )[\w ]+$/, said => { const s = STATUS.find(([n]) => n.toLowerCase() === said.toLowerCase()); return s ? `<span class="st-said">${statusIcon(s[1])}${said}</span>` : said; });
export const about = f => f.meta.includes(f.project) ? f.meta : `${f.meta} · ${f.project}`;
export const quote = f => { const c = comments.find(c => c.id === f.comment); return c ? plain(c.body) : ""; };
/* As a row. An entry about a task opens the task, at the comment if there is one; any other leads to its project. */
export const entry = (f, when, but) => `<li data-key="f-${f.id}">${pic(f.who)}<div><p>${told(f, but)}</p>${f.comment ? `<p class="quote">${esc(quote(f))}</p>` : ""}<small>${f.task ? `<a class="t-open" href="${taskPage(f.task)}" draggable="false">${esc(about(f))}</a>` : `<a href="projects.html#${f.project.toLowerCase().replace(/ /g, "-")}">${esc(about(f))}</a>`}</small></div><small>${when}</small></li>`;

export function workOf(id) {
  const left = tasks.filter(t => t.who === id && !isDone(t)), late = left.filter(isLate).length;
  return `${left.length || "No"} open ${left.length === 1 ? "task" : "tasks"}${late ? `, ${late} overdue` : ""}`;
}
/* The time where they are, now. */
export const timeAt = zone => new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" }).format();
export const offset = zone => new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts().find(p => p.type === "timeZoneName").value;
const RENAMED = { "Asia/Saigon": "Asia/Ho_Chi_Minh", "Asia/Calcutta": "Asia/Kolkata", "Asia/Rangoon": "Asia/Yangon", "Asia/Katmandu": "Asia/Kathmandu", "Europe/Kiev": "Europe/Kyiv" }; // browsers still list some under their old names
export const today = zone => RENAMED[zone] || zone, placeOf = zone => today(zone).split("/").pop().replace(/_/g, " ");

const cardOf = wrap => wrap.querySelector(":scope > .kx-hover-card");
let count = 0, shown = null; // shown: the name whose card is open
function make(wrap) {
  const link = wrap.firstElementChild, id = link.dataset.person, { email, zone } = team[id], [called, role] = people[id]; let card = cardOf(wrap);
  if (!card) {
    card = document.createElement("span"); card.className = "kx-hover-card"; card.hidden = true; card.popover = "manual"; card.says = `person-${++count}`;
    link.setAttribute("aria-describedby", card.says); wrap.append(card);
  }
  card.innerHTML = `<span class="kx-hover-card-header">${pic(id, "lg")}<span class="kx-hover-card-heading"><span class="kx-hover-card-title">${esc(called)}${id === ME ? " (you)" : ""}</span><span class="kx-hover-card-meta" id="${card.says}">${esc(role || email)}</span></span></span>
    <span class="kx-hover-card-body">${badges(id)}${role ? `<span>${esc(email)}</span>` : ""}<span>${timeAt(zone)} in ${esc(placeOf(zone))}</span><span>${workOf(id)}</span></span>`;
  initHoverCards(wrap.parentElement);
}
for (const type of ["pointerover", "focusin"]) document.addEventListener(type, e => { // on the way down, so the card is there when the component hears of it
  const wrap = e.target.closest?.(".kx-hover-card-wrap"); if (wrap?.firstElementChild.matches(".person") && cardOf(wrap)?.hidden !== false) make(wrap);
}, true);

function place() {
  const card = cardOf(shown), at = shown.firstElementChild.getBoundingClientRect(), gap = 8, w = card.offsetWidth, h = card.offsetHeight, up = at.bottom + gap + h > innerHeight - gap && at.top - gap - h >= gap;
  if (up) card.dataset.side = "top"; else delete card.dataset.side;
  Object.assign(card.style, { left: `${Math.max(gap, Math.min(at.left, innerWidth - w - gap))}px`, top: `${up ? at.top - gap - h : at.bottom + gap}px` });
}
function hide() { const card = cardOf(shown); shown = null; card.hidden = true; if (card.matches(":popover-open")) card.hidePopover(); }
document.addEventListener("kx-hover-card-toggle", e => {
  const wrap = e.target.parentElement; if (!wrap?.firstElementChild.matches(".person")) return;
  if (!e.detail.open) { if (shown === wrap) hide(); return; }
  if (shown) hide(); shown = wrap; e.target.showPopover(); place();
});
addEventListener("resize", () => { if (shown?.isConnected) place(); });
document.addEventListener("scroll", e => { // the card goes along with its name, and closes once that is out of sight
  if (!shown?.isConnected || shown.contains(e.target)) return;
  const at = shown.getBoundingClientRect(), box = e.target.getBoundingClientRect?.() ?? { top: 0, bottom: innerHeight };
  if (!shown.querySelector(":focus-visible") && (at.top >= Math.min(innerHeight, box.bottom) || at.bottom <= Math.max(0, box.top))) hide(); else place();
}, true);
addEventListener("keydown", e => { // the first Escape is for the card, not for the panel or the list its name is in
  if (e.key !== "Escape" || !shown?.isConnected) return; hide(); e.preventDefault(); e.stopImmediatePropagation();
}, true);
