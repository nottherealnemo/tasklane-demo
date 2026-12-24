/**
 * Kinetic — Transcript behavior.
 * What people say, written down line by line while they talk, with a translation above the original when one is chosen.
 * It follows new lines while you are at the end and stays put while you read higher up.
 *
 *   const transcript = createTranscript(el);
 *   const line = transcript.add({ name: "Leo Park", time: "0:42", lang: "en" });
 *   line.append("We start on ");  line.append("Monday.");      as the words arrive
 *   line.finish();                                             the line is complete, and read out once
 *   line.translate({ busy: true });                            a placeholder while a translation is on its way
 *   line.translate({ text: "Empezamos el lunes.", lang: "es" });
 *   line.translate(null);                                      only the original again
 *   line.remove();                                             a line that was never completed
 *
 * add({ …, text, done: true }) puts back a line from before, without reading it out. loading(true) shows placeholders until the
 * first line can come. clear() empties it. Text is untrusted and only ever set as text. It does not listen, record or translate.
 */
const DOWN = '<svg data-lucide="arrow-down" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>';
const made = new WeakMap(), NEAR = 32, WAIT = 900; // WAIT: a translation that comes right after the line is read out instead of it
const make = (tag, className, text) => { const n = document.createElement(tag); n.className = className; if (text !== undefined) n.textContent = text; return n; };

export function createTranscript(el) {
  if (made.has(el)) return made.get(el);
  const log = el.querySelector(".kx-transcript-log"), empty = log.querySelector(".kx-transcript-empty");
  const list = make("ol", "kx-transcript-list"), status = make("p", "kx-transcript-status"), jump = make("button", "kx-btn kx-transcript-jump"), wait = make("div", "kx-transcript-loading");
  list.setAttribute("role", "list"); status.setAttribute("role", "status"); jump.type = "button"; jump.dataset.intent = "secondary"; jump.dataset.size = "sm"; jump.innerHTML = `${DOWN}Latest`; jump.hidden = true;
  wait.hidden = true; wait.innerHTML = '<div class="kx-skeleton-group"><span class="kx-skeleton"></span><span class="kx-skeleton"></span></div>'.repeat(3);
  log.append(list, wait); el.append(jump, status);

  let lines = [], pinned = true, timer = 0;
  const toEnd = () => { pinned = true; jump.hidden = true; log.scrollTop = log.scrollHeight; };
  const look = () => { if (empty) empty.hidden = lines.length > 0 || !wait.hidden; };
  log.addEventListener("scroll", () => { pinned = log.scrollHeight - log.scrollTop - log.clientHeight < NEAR; jump.hidden = pinned; }, { passive: true });
  const grown = new ResizeObserver(() => { if (pinned) log.scrollTop = log.scrollHeight; }); grown.observe(list); grown.observe(log);
  jump.addEventListener("click", () => { toEnd(); log.focus({ preventScroll: true }); });

  const api = {
    el,
    get lines() { return [...lines]; },
    add({ name, time = "", text = "", lang = "", done = false }) {
      const item = make("li", "kx-transcript-line"), head = make("p", "kx-transcript-head"), original = make("p", "kx-transcript-text", text), other = make("p", "kx-transcript-translation");
      head.append(make("span", "kx-transcript-name", name)); if (time) head.append(make("span", "kx-transcript-time", time));
      if (lang) original.lang = lang; other.hidden = true; item.dataset.state = done ? "done" : "live"; item.append(head, other, original);
      const line = {
        el: item,
        get text() { return original.textContent; },
        append(more) { original.append(more); },
        finish() {
          item.dataset.state = "done"; clearTimeout(timer);
          timer = setTimeout(() => { const from = other.hidden || other.hasAttribute("aria-busy") ? original : other; status.lang = from.lang; status.textContent = `${name}: ${from.textContent}`; }, WAIT);
        },
        translate(to) {
          other.hidden = !to; item.toggleAttribute("data-translated", !!to); other.toggleAttribute("aria-busy", !!to?.busy);
          if (to?.busy) { other.removeAttribute("lang"); other.replaceChildren(make("span", "kx-skeleton")); } else { other.textContent = to?.text ?? ""; other.lang = to?.lang ?? ""; }
        },
        remove() { item.remove(); lines = lines.filter((l) => l !== line); look(); }
      };
      lines.push(line); list.append(item); look(); if (pinned) toEnd();
      return line;
    },
    loading(on) { wait.hidden = !on; log.setAttribute("aria-busy", String(on)); look(); if (on) toEnd(); },
    clear() { clearTimeout(timer); lines = []; list.replaceChildren(); status.textContent = ""; look(); toEnd(); log.scrollTop = 0; }
  };
  made.set(el, api);
  return api;
}
