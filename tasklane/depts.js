/* Departments: how one is shown, and what is going on in it. The badge is a Kinetic Badge with the colour of the department (depts.css) and always its name. */
import { esc, DEPTS, TODAY, team, tasks, isDone, isLate, waitsFor } from "./data.js";

export const slug = s => s.toLowerCase().replace(/ /g, "-"), deptPage = d => `departments.html?department=${slug(d)}`;
export const badge = d => `<span class="kx-badge dept" data-dept="${slug(d)}">${esc(d)}</span>`;
export const badgeLink = d => `<a class="kx-badge dept" data-dept="${slug(d)}" href="${deptPage(d)}" draggable="false">${esc(d)}</a>`;
/* Those a person belongs to, the main one first. one: what each is shown as. */
export const badges = (id, one = badge) => `<span class="depts">${team[id].depts.map(one).join(" ")}</span>`;

export const SOON = 7; // days that count as soon
export const membersOf = d => Object.keys(team).filter(id => team[id].depts.includes(d)), openIn = d => tasks.filter(t => t.dept === d && !isDone(t));
/* What an open task still waits for. Once that is completed, nothing holds it up. */
export const holdsBack = t => isDone(t) ? [] : waitsFor(t).filter(o => !isDone(o));
export function stateOf(d) {
  const open = openIn(d).sort((a, b) => a.due - b.due);
  return { open, blocked: open.filter(t => holdsBack(t).length), late: open.filter(isLate), soon: open.filter(t => !isLate(t) && t.due <= TODAY + SOON), asked: tasks.filter(t => t.dept !== d && holdsBack(t).some(o => o.dept === d)).sort((a, b) => a.due - b.due) };
}
