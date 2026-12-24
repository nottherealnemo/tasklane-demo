/**
 * Kinetic — Conversation behavior.
 * The list of chat messages: it follows new words while you are at the end, stays put while you read higher up,
 * and tells screen readers about a reply once, when it is complete, instead of word by word.
 *
 * The short way: hand over one function that writes replies. It works the same for a script and for a model.
 *
 *   connectConversation(root, {
 *     async respond(prompt, reply, { signal, history }) {
 *       reply.thinking("Reading Marketing tasks");
 *       for await (const words of source(prompt, signal)) reply.append(words);
 *       reply.attach(createSourceList([…]));
 *     }
 *   });
 *
 * root holds one .kx-conversation and one .kx-prompt-composer, and may hold [data-prompt] suggestions. It sends,
 * stops (signal aborts), writes again, and shows a thrown error as a failed reply. history is the earlier turns,
 * [{ from, text }]. Returns { log, ask(prompt), stop(), clear() }.
 *
 * Or drive the list yourself: createConversation(el) gives add({ from, text }), clear(), announce(text), messages.
 */
import { createChatMessage } from "../chat-message/chat-message.js";
import { initPromptComposers, setPromptBusy } from "../prompt-composer/prompt-composer.js";

const DOWN = '<svg data-lucide="arrow-down" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>';
const made = new WeakMap(), SPOKEN = 600, NEAR = 32;

export function createConversation(el) {
  if (made.has(el)) return made.get(el);
  const log = el.querySelector(".kx-conversation-log"), empty = log.querySelector(".kx-conversation-empty");
  const list = document.createElement("div"), status = document.createElement("p"), jump = document.createElement("button");
  list.className = "kx-conversation-list"; status.className = "kx-conversation-status"; status.setAttribute("role", "status");
  jump.type = "button"; jump.className = "kx-btn kx-conversation-jump"; jump.dataset.intent = "secondary"; jump.dataset.size = "sm"; jump.innerHTML = `${DOWN}Latest`; jump.hidden = true;
  log.append(list); el.append(jump, status);

  let messages = [], pinned = true, timer = 0;
  const toEnd = () => { pinned = true; jump.hidden = true; log.scrollTop = log.scrollHeight; };
  log.addEventListener("scroll", () => { pinned = log.scrollHeight - log.scrollTop - log.clientHeight < NEAR; jump.hidden = pinned; }, { passive: true });
  const grown = new ResizeObserver(() => { if (pinned) log.scrollTop = log.scrollHeight; }); grown.observe(list); grown.observe(log);
  jump.addEventListener("click", () => { toEnd(); log.focus({ preventScroll: true }); });

  const announce = (text) => { clearTimeout(timer); status.textContent = ""; timer = setTimeout(() => { status.textContent = text; }, 80); };
  list.addEventListener("kx-chat-message-state", (e) => {
    const { state, message } = e.detail;
    if (state === "thinking") announce(`${message.name} is thinking`);
    else if (state === "stopped") announce("Reply stopped");
    else if (state === "failed") announce(message.el.querySelector(".kx-chat-message-note").textContent);
    else if (state === "done") {
      const words = message.plain(), more = [...message.el.querySelectorAll("[data-announce]")].map((n) => n.dataset.announce);
      announce([`${message.name}: ${words.length > SPOKEN ? `${words.slice(0, SPOKEN)}… The rest is in the conversation.` : words}`, ...more].join("\n"));
    }
  });

  const api = {
    el, announce,
    get messages() { return [...messages]; },
    add(options) {
      const message = createChatMessage(options);
      if (empty) empty.hidden = true;
      messages.push(message); list.append(message.el); toEnd();
      if (message.state === "thinking") announce(`${message.name} is thinking`);
      return message;
    },
    clear() { for (const m of messages) m.stop?.(); messages = []; list.replaceChildren(); clearTimeout(timer); status.textContent = ""; if (empty) empty.hidden = false; toEnd(); log.scrollTop = 0; }
  };
  made.set(el, api);
  return api;
}

export function connectConversation(root, { respond, name = "Assistant" }) {
  const talk = createConversation(root.querySelector(".kx-conversation")), form = root.querySelector(".kx-prompt-composer"), input = form.querySelector("textarea");
  initPromptComposers(root);
  let current = null; // the reply being written
  const rest = () => (matchMedia("(pointer: coarse)").matches ? talk.el.querySelector(".kx-conversation-log") : input).focus({ preventScroll: true }); // a phone's keyboard stays down

  async function run(prompt, reply, history) {
    current = reply; setPromptBusy(form, true);
    const { signal } = reply;
    try { await respond(prompt, reply, { signal, history }); if (!signal.aborted) reply.finish(); }
    catch (error) { if (!signal.aborted) { console.error(error); reply.fail(); } }
    if (current === reply && reply.signal === signal) { current = null; setPromptBusy(form, false); }
  }
  const turns = (list) => list.map(({ el, text }) => ({ from: el.dataset.from, text }));
  function ask(prompt) {
    if (current || !prompt.trim()) return false;
    const history = turns(talk.messages);
    talk.add({ from: "user", text: prompt });
    run(prompt, talk.add({ from: "assistant", name }), history);
    return true;
  }
  function stop() { const reply = current; if (!reply) return; current = null; reply.stop(); setPromptBusy(form, false); }

  root.addEventListener("kx-prompt-submit", (e) => { if (!ask(e.detail.text)) e.preventDefault(); });
  root.addEventListener("kx-prompt-stop", () => { stop(); rest(); });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-prompt]"); if (b && ask(b.dataset.prompt || b.textContent)) rest();
  });
  root.addEventListener("kx-chat-message-action", (e) => {
    const { action, message } = e.detail, all = talk.messages, at = all.indexOf(message);
    if (action !== "regenerate" || current || at < 1) return;
    message.restart(); run(all[at - 1].text, message, turns(all.slice(0, at - 1)));
  });
  return { log: talk, ask, stop, clear() { stop(); talk.clear(); } };
}
