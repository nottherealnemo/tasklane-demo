/* What a comment can hold: lines, lists, quotes and code, with bold, italic, inline code and people in them, and files; the description of a task also headings. It is kept as plain data,
   never as HTML, and drawn again node by node, so nothing someone types or pastes can become markup.
   A comment is a list of blocks: { k: "p" | "h" | "ul" | "ol" | "quote" | "code" | "files", of: lines }. A quote of another comment also has from (the
   comment) and who. A line is a list of pieces: { t: text, b, i, c } or { at: a person's id }; in files, { file, name, size, w, h } (files.js). */
import { ME, people, byKey } from "./data.js";
import { filesOf } from "./files.js";

const LINES = ["p", "h", "quote"]; // blocks whose lines are only broken, not items of a list
export function read(root) {
  const blocks = []; let block = null, line = null;
  const start = (k, more) => { block = { k, of: [line = []], ...more }; blocks.push(block); };
  const need = () => { if (!block) start("p"); };
  const walk = (node, s) => {
    for (const n of node.childNodes) {
      if (n.nodeType === 3) {
        n.data.replace(/\u200b/g, "").replace(/\u00a0/g, " ").split("\n").forEach((t, j) => {
          if (j) { need(); block.of.push(line = []); } if (!t) return;
          need(); const last = line.at(-1); if (last?.t && ["b", "i", "c"].every(k => !last[k] === !s[k])) last.t += t; else line.push({ t, ...s });
        });
        continue;
      }
      if (n.nodeType !== 1) continue; const tag = n.tagName, quoted = block?.k === "quote";
      if (people[n.dataset.at]) { need(); line.push({ at: n.dataset.at }); }
      else if (tag === "BR") { if (node.tagName !== "LI" && (n.nextSibling || node === root)) { need(); block.of.push(line = []); } } // the last one in a block only holds it open
      else if (tag === "PRE") { blocks.push({ k: "code", of: plainLines(n).map(t => t ? [{ t }] : []) }); block = null; }
      else if (tag === "BLOCKQUOTE" && !quoted) { start("quote", people[n.dataset.who] && { from: +n.dataset.from || 0, who: n.dataset.who }); walk(n, s); block = null; }
      else if (/^H[1-6]$/.test(tag) && !quoted) { start("h"); walk(n, s); block = null; }
      else if ((tag === "UL" || tag === "OL") && !quoted) { block = { k: tag.toLowerCase(), of: [] }; blocks.push(block); for (const li of n.querySelectorAll("li")) { block.of.push(line = []); walk(li, s); } block = null; }
      else if (/^(DIV|P|LI|BLOCKQUOTE)$/.test(tag)) { if (LINES.includes(block?.k)) block.of.push(line = []); walk(n, s); }
      else walk(n, /^(B|STRONG)$/.test(tag) ? { ...s, b: 1 } : /^(I|EM)$/.test(tag) ? { ...s, i: 1 } : tag === "CODE" ? { ...s, c: 1 } : s);
    }
  };
  walk(root, {});
  const blank = l => !l.some(p => p.at || p.t.trim());
  for (const x of blocks) if (LINES.includes(x.k) || x.k === "code") { while (x.of.length && blank(x.of[0])) x.of.shift(); while (x.of.length && blank(x.of.at(-1))) x.of.pop(); } else x.of = x.of.filter(l => !blank(l));
  return blocks.filter(x => x.of.length);
}
/* The text of a node with its line breaks, as it looks while writing. */
export function typed(node) { return [...node.childNodes].map(n => n.nodeType === 3 ? n.data.replace(/\u200b/g, "").replace(/\u00a0/g, " ") : n.nodeName === "BR" ? "\n" : typed(n)).join(""); }
const plainLines = pre => typed(pre).replace(/\n$/, "").split("\n");

const make = (tag, ...inside) => { const n = document.createElement(tag); n.append(...inside); return n; };
const nameOf = id => people[id]?.[0] ?? "Someone";
export function person(id) { const n = make("span", `@${nameOf(id)}`); n.className = "mention"; n.dataset.at = id; if (id === ME) n.dataset.me = ""; n.contentEditable = "false"; return n; }
/* The same in a comment that is read: a link to their profile, which gets its card from people.js. */
function mention(id) {
  if (!Object.hasOwn(people, id)) return make("span", `@${nameOf(id)}`); const n = make("a", `@${nameOf(id)}`), wrap = make("span", n); wrap.className = "kx-hover-card-wrap";
  n.className = "kx-hover-card-trigger person mention"; n.href = `profile.html?person=${id}`; n.dataset.person = n.dataset.at = id; if (id === ME) n.dataset.me = ""; return wrap;
}
const LINK = /(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]'])/;
const KEYS = /\b([A-Z]{3}-\d{1,6})\b/; // the number of a task: a link to it, where there is one
function taskLink(t) { const a = make("a", t.key); a.className = "key"; a.href = `task.html?task=${t.key}`; a.dataset.task = t.key; a.title = t.title; return a; }
function piece(p, links) {
  if (p.at) return [links ? mention(p.at) : person(p.at)];
  if (p.c) return [make("code", p.t)];
  const parts = links ? p.t.split(LINK).map((t, i) => { if (i % 2 === 0) return t; const a = make("a", t); a.href = t; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; }).flatMap(n => typeof n === "string" ? n.split(KEYS).map((s, i) => i % 2 && byKey(s) ? taskLink(byKey(s)) : s) : [n]) : [p.t];
  if (!p.b && !p.i) return parts;
  const n = make(p.b ? "b" : "i"), inner = p.b && p.i ? n.appendChild(make("i")) : n; inner.append(...parts); return [n];
}
const flat = l => l.map(p => p.at ? `@${nameOf(p.at)}` : p.file ? p.name : p.t).join("");
/* links: web addresses and people become links. Not while editing: there they are still text. Files are not part of the text; whoever draws the comment adds them. */
export function write(blocks, links) {
  const out = document.createDocumentFragment();
  const hold = n => { if (!n.textContent) n.append(make("br")); return n; }; // an empty line needs one to be there at all
  for (const { k, of, from, who } of blocks) {
    if (k === "files") continue;
    if (k === "code") { out.append(hold(make("pre", of.map(flat).join("\n")))); continue; }
    if (k === "ul" || k === "ol") { out.append(make(k, ...of.map(l => make("li", ...l.flatMap(p => piece(p, links)))))); continue; }
    const n = make(k === "quote" ? "blockquote" : k === "h" ? "h4" : "p", ...of.flatMap((l, i) => [...i ? [make("br")] : [], ...l.flatMap(p => piece(p, links))])); out.append(hold(n));
    if (k === "quote" && people[who]) Object.assign(n.dataset, { from: from || 0, who, name: `${who === ME ? "You" : nameOf(who)} wrote` });
  }
  return out;
}
export const withFiles = (blocks, files) => [...blocks.filter(b => b.k !== "files"), ...files.length ? [{ k: "files", of: files.map(f => [f]) }] : []];
/* One line of what was said, for lists: not what it quotes, unless that is all there is. */
export function plain(blocks) {
  const say = list => list.flatMap(b => b.of).map(flat).join(" ").trim(), files = filesOf(blocks);
  return say(blocks.filter(b => b.k !== "quote" && b.k !== "files")) || (files.length ? `Attached ${files.map(f => f.name).join(", ")}` : say(blocks));
}
/* The addresses in it, each once. Not those in code or in a quote. */
export const linksIn = blocks => [...new Set(blocks.filter(b => b.k !== "code" && b.k !== "quote").flatMap(b => b.of.flat()).filter(p => p.t && !p.c).flatMap(p => p.t.split(LINK).filter((_, i) => i % 2)))];
/* A comment as a quote. People in it become plain text, so quoting does not mention them again; long ones are cut. */
export function quoted(c) {
  const said = c.body.filter(b => b.k !== "quote" && b.k !== "files"), lines = (said.length ? said.flatMap(b => b.of) : [[{ t: plain(c.body) }]]).map(flat); let left = 280; const of = [];
  for (const l of lines) { if (left <= 0) break; const all = [...l]; of.push([{ t: all.length > left ? `${all.slice(0, left).join("").trimEnd()}…` : l }]); left -= all.length; }
  return { k: "quote", of, from: c.id, who: c.who };
}
