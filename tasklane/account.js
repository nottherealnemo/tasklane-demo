/* The signed-in person around every page: their name, role and photo in the sidebar and the top bar, and the theme. The menu there is a Kinetic
   Dropdown Menu; it leads to their profile and their settings. */
import { ME, people, me, onMe, face } from "./data.js";

const $$ = s => [...document.querySelectorAll(s)];
function draw() {
  const [name, role] = people[ME];
  for (const n of $$("[data-me=name]")) n.textContent = name; for (const n of $$("[data-me=role]")) n.textContent = role;
  for (const n of $$("[data-me=initial]")) if (!me.photo || n.firstElementChild?.src !== me.photo) n.innerHTML = face(ME); // the page may have drawn it already, from its first frame
  for (const b of $$(".account > button")) b.setAttribute("aria-label", `Account, ${name}`);
}
/* "system", "light" or "dark". Every control that chooses it follows. */
const theme = () => localStorage.getItem("tasklane.theme") || "system";
export function setTheme(v) {
  if (v === "system") { delete document.documentElement.dataset.theme; localStorage.removeItem("tasklane.theme"); } else { document.documentElement.dataset.theme = v; localStorage.setItem("tasklane.theme", v); }
  for (const i of $$("[data-theme-choice]")) if (i.type === "radio") i.checked = i.dataset.themeChoice === v; else i.setAttribute("aria-checked", String(i.dataset.themeChoice === v));
}
addEventListener("storage", e => { if (e.key === "tasklane.theme") setTheme(theme()); });
for (const m of $$(".account")) {
  m.addEventListener("kx-menu-select", e => { const v = e.detail.item.dataset.themeChoice; if (v) setTheme(v); });
  m.addEventListener("keydown", e => { const a = e.target.closest("a[href]"); if (a && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); a.click(); } }, true); // the menu takes these keys for itself, and the link would not be followed
}
/* Every page says once that none of it is real. */
$$(".scroll")[0].insertAdjacentHTML("beforeend", `<p class="fiction">Tasklane is a demo. Fernhill Digital, its customers, people, prices and deals are invented, and the vendors it names have no part in it.</p>`);
onMe(draw); draw(); setTheme(theme());
import "./assistant.js"; // on every page
