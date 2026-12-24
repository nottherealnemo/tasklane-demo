/**
 * Kinetic — Chat Message behavior.
 * One turn in a chat, drawn from text and driven through its states. Whatever writes the reply (a script,
 * later a model) only calls these methods; it never hands over HTML.
 *
 *   const reply = createChatMessage({ from: "assistant" });   log.append(reply.el)
 *   reply.thinking("Reading Marketing tasks")   what it is doing, before the first words
 *   reply.append("**Three** tasks are late…")   the next piece of text; call it as often as you like
 *   reply.attach(node)                          a source list, a confirmation, an access notice…
 *   reply.finish() / reply.stop() / reply.fail("Could not reach the server.")
 *   reply.restart()                             empty again and thinking, for "Write again"
 *   reply.signal                                an AbortSignal, aborted when the reply is stopped or restarted
 *
 * Text is untrusted. It is read as a small part of Markdown (paragraphs, headings, lists, quotes, code, bold,
 * italic, links) and drawn node by node with textContent, so tags in it stay text. Pictures are never loaded,
 * and only http(s) links and links inside this site work; a link to another site shows which one.
 * What a person wrote is shown exactly as typed.
 *
 * Events, both bubbling from the message:
 *   kx-chat-message-state    detail { state, message }          thinking | writing | done | stopped | failed
 *   kx-chat-message-action   detail { action, value, message }  copy | regenerate | feedback ("up" | "down" | null)
 */
const COPY = '<svg data-lucide="copy" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
const CHECK = '<svg data-lucide="check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>';
const AGAIN = '<svg data-lucide="refresh-cw" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>';
const UP = '<svg data-lucide="thumbs-up" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/><path d="M7 10v12"/></svg>';
const DOWN = '<svg data-lucide="thumbs-down" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/><path d="M17 14V2"/></svg>';

const make = (tag, className, ...inside) => { const n = document.createElement(tag); if (className) n.className = className; n.append(...inside); return n; };

/** A URL for an http(s) address or one inside this site, else null (javascript:, data:, file: …). */
export function safeLink(address) {
  let url; try { url = new URL(address, document.baseURI); } catch { return null; }
  return ["http:", "https:"].includes(url.protocol) && url.hostname ? url : null;
}

/* ---- text to nodes ---- */
const INLINE = /`([^`\n]+)`|\*\*([^*\n]+(?:\*[^*\n]+)*)\*\*|\*([^\s*](?:[^*\n]*[^\s*])?)\*|\[([^[\]\n]+)\]\(([^\s()]+(?:\([^\s()]*\)[^\s()]*)*)\)|(https?:\/\/[^\s<>"`*]*[^\s<>"`*.,;:!?)\]'])/g;

function link(label, address) {
  const url = safeLink(address); if (!url) return label;
  const a = make("a", "", label); a.href = url.href;
  if (url.origin === location.origin) return a;
  a.target = "_blank"; a.rel = "noopener noreferrer nofollow";
  if (label !== address) a.append(make("span", "kx-chat-message-host", ` (${url.host})`)); // the words may name another site
  return a;
}
function inline(text) {
  const out = []; let at = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    const [all, code, bold, italic, label, address, bare] = m;
    out.push(code ? make("code", "", code) : bold ? make("strong", "", ...inline(bold)) : italic ? make("em", "", ...inline(italic)) : label ? link(label, address) : link(bare, bare));
    at = m.index + all.length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}
const lines = (list) => list.flatMap((l, i) => i ? [document.createElement("br"), ...inline(l)] : inline(l));

const FENCE = /^\s*```/, ITEM = /^\s*(?:[-*•]|(\d{1,9})[.)])\s+(.*)$/, HEAD = /^#{1,6}\s+(.*)$/, QUOTE = /^\s*>\s?/;
/** Blocks of the text: { src, draw() }. src tells whether a block already on screen has changed. */
function blocks(text) {
  const all = text.replace(/\r\n?/g, "\n").split("\n"), out = [];
  for (let i = 0; i < all.length;) {
    const from = i, line = all[i], item = line.match(ITEM);
    let draw;
    if (!line.trim()) { i++; continue; }
    if (FENCE.test(line)) {
      const code = []; for (i++; i < all.length && !FENCE.test(all[i]); i++) code.push(all[i]); i++;
      draw = () => { const pre = make("pre", "", make("code", "", code.join("\n"))); pre.tabIndex = 0; pre.setAttribute("role", "region"); pre.setAttribute("aria-label", "Code"); return pre; };
    } else if (HEAD.test(line)) {
      i++; draw = () => make("p", "kx-chat-message-heading", ...inline(line.match(HEAD)[1]));
    } else if (item) {
      const items = [], numbered = item[1] !== undefined;
      for (; i < all.length; i++) {
        const next = all[i].match(ITEM);
        if (next && (next[1] !== undefined) === numbered) items.push([next[2]]);
        else if (!next && /^\s+\S/.test(all[i])) items.at(-1).push(all[i].trim());
        else break;
      }
      draw = () => { const list = make(numbered ? "ol" : "ul", "", ...items.map((x) => make("li", "", ...lines(x)))); if (numbered) list.start = +item[1]; return list; };
    } else if (QUOTE.test(line)) {
      const said = []; for (; i < all.length && QUOTE.test(all[i]); i++) said.push(all[i].replace(QUOTE, ""));
      draw = () => make("blockquote", "", make("p", "", ...lines(said)));
    } else {
      const said = []; do said.push(all[i++].trim()); while (i < all.length && all[i].trim() && ![FENCE, HEAD, ITEM, QUOTE].some((r) => r.test(all[i])));
      draw = () => make("p", "", ...lines(said));
    }
    out.push({ src: all.slice(from, i).join("\n"), draw });
  }
  return out;
}
/** While the text is still coming, a half-written link or bold word is shown as what it will become. */
function settle(text) {
  const cut = text.lastIndexOf("\n") + 1; let last = text.slice(cut);
  if ((text.match(/^\s*```/gm) || []).length % 2) return text;
  last = last.replace(/\[([^[\]]*)(?:\]\([^()\s]*|\])?$/, "$1");
  if ((last.match(/`/g) || []).length % 2) last = last.endsWith("`") ? last.slice(0, -1) : last + "`";
  if ((last.match(/\*\*/g) || []).length % 2) last = last.endsWith("**") ? last.slice(0, -2) : last.replace(/\*$/, "") + "**";
  return text.slice(0, cut) + last;
}
/** Draw text into an element, keeping the blocks that did not change (so a selection or focus in them stays). */
export function writeFormatted(el, text) {
  const next = blocks(text);
  next.forEach((b, i) => {
    const now = el.children[i];
    if (now?.kxSrc === b.src) return;
    const node = b.draw(); node.kxSrc = b.src;
    now ? now.replaceWith(node) : el.append(node);
  });
  while (el.children.length > next.length) el.lastElementChild.remove();
}

/* ---- the message ---- */
export function createChatMessage({ from = "assistant", text = "", name = from === "user" ? "You" : "Assistant" } = {}) {
  const el = make("article", "kx-chat-message"), content = make("div", "kx-chat-message-content");
  el.dataset.from = from; el.setAttribute("aria-label", name); el.tabIndex = -1; el.append(content);
  if (from === "user") { content.textContent = text; el.dataset.state = "done"; return { el, name, text, state: "done", plain: () => text }; }

  const status = make("p", "kx-chat-message-thinking"), extras = make("div", "kx-chat-message-extras"), note = make("p", "kx-chat-message-note"), actions = make("div", "kx-chat-message-actions"), said = make("span", "kx-chat-message-said");
  actions.setAttribute("role", "group"); actions.setAttribute("aria-label", "Reply actions"); said.setAttribute("role", "status");
  const button = (action, icon, label) => {
    const b = make("button", "kx-btn"); b.type = "button"; b.dataset.intent = "ghost"; b.dataset.size = "sm"; b.dataset.action = action;
    b.innerHTML = icon; b.setAttribute("aria-label", label); b.title = label; actions.append(b); return b;
  };
  const copy = button("copy", COPY, "Copy"), up = button("up", UP, "Good reply"), down = button("down", DOWN, "Poor reply");
  button("regenerate", AGAIN, "Write again");
  actions.append(said); el.prepend(status); el.append(extras, note, actions);

  let source = "", state = "", frame = 0, abort, copied = 0;
  const running = () => state === "thinking" || state === "writing";
  const emit = (type, detail) => el.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: { ...detail, message } }));
  const draw = () => { cancelAnimationFrame(frame); frame = 0; writeFormatted(content, state === "writing" ? settle(source) : source); };
  function rate(value) { up.setAttribute("aria-pressed", String(value === "up")); down.setAttribute("aria-pressed", String(value === "down")); }
  function enter(next) {
    state = el.dataset.state = next; status.hidden = next !== "thinking"; actions.hidden = running();
    el.setAttribute("aria-busy", String(running()));
    if (!running()) { draw(); copy.hidden = up.hidden = down.hidden = !source.trim(); }
    emit("kx-chat-message-state", { state });
  }
  function end(next, text) { if (!running()) return; note.textContent = text; note.hidden = !text; enter(next); }

  const message = {
    el, name,
    get text() { return source; }, get state() { return state; }, get signal() { return abort.signal; },
    /** The words without marks, for announcing. */
    plain: () => [...content.querySelectorAll("p, li, pre")].map((n) => n.textContent).join("\n"),
    thinking(label = "Thinking") { if (!running()) return; status.textContent = label; if (state !== "thinking" && !source) enter("thinking"); },
    append(chunk) {
      if (!running()) return; // late words after Stop are dropped
      source += chunk; if (state !== "writing") enter("writing");
      frame ||= requestAnimationFrame(draw);
    },
    attach(node) { if (running()) extras.append(node); },
    finish() { end("done", ""); },
    stop() { if (!running()) return; abort.abort(); end("stopped", "You stopped this reply."); },
    fail(reason = "Something went wrong. Try again.") { end("failed", reason); },
    restart() {
      abort?.abort(); abort = new AbortController(); source = ""; content.replaceChildren(); extras.replaceChildren(); note.textContent = said.textContent = ""; note.hidden = true;
      if (actions.contains(document.activeElement)) el.focus({ preventScroll: true }); // its button is about to go
      rate(null); status.textContent = "Thinking"; enter("thinking");
    }
  };
  actions.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const action = b.dataset.action;
    if (action === "regenerate") return emit("kx-chat-message-action", { action, value: null });
    if (action !== "copy") {
      const value = b.getAttribute("aria-pressed") === "true" ? null : action; rate(value);
      return emit("kx-chat-message-action", { action: "feedback", value });
    }
    let ok = true; try { await navigator.clipboard.writeText(source); } catch { ok = false; }
    said.textContent = ok ? "Copied" : "Could not copy. Select the text instead."; said.toggleAttribute("data-shown", !ok);
    if (ok) copy.innerHTML = CHECK;
    clearTimeout(copied); copied = setTimeout(() => { copy.innerHTML = COPY; said.textContent = ""; said.removeAttribute("data-shown"); }, 4000);
    if (ok) emit("kx-chat-message-action", { action, value: source });
  });
  message.restart();
  if (text) { message.append(text); message.finish(); }
  return message;
}
