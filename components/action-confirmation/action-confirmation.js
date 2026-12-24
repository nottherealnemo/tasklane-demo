/**
 * Kinetic — Action Confirmation.
 * A card in the conversation that says exactly what will change and does nothing until the person agrees.
 *
 *   const card = createActionConfirmation({ title: "Move 2 tasks to Mai Tran?", changes: [{ label: "Owner", from: "Leo Park", to: "Mai Tran" }], confirmLabel: "Move tasks" });
 *   reply.attach(card.el);
 *   card.decision.then(async (yes) => { if (yes) { await move(); card.settle("done", "2 tasks moved to Mai Tran."); } });
 *
 * decision resolves once, true or false. After yes the card is busy until settle("done" | "failed", text); after no it
 * says that nothing was changed. kx-action-decision bubbles from the card too, detail { approved }.
 * Do not wait for the decision before the reply is finished: the person should be able to ask something else first.
 * When the assistant could be wrong, let the person correct it before they agree:
 *   createActionConfirmation({ fields: [{ name: "client", label: "Client", options: [{ value, label, group }], value: "", placeholder: "Choose a client" }, { name: "hours", label: "Hours", value: "3" }],
 *     review: (values) => ({ title, body, changes, confirmLabel, missing: values.client ? "" : "Which client is this for?", wrong: ["client"] }) });
 * review says what those values would do, at the start and each time one changes. While it returns missing, that question is shown, the
 * fields named in wrong are marked and the action cannot be confirmed. A field without options is a text box. review can return values
 * to change other fields along. card.values are the values now, card.refresh() asks review again when something else has changed, and
 * card.approve() is the same as pressing the action: false if something is missing.
 *
 * Build it from the action your code will run, never from words in a reply, and check the permission again when it runs.
 */
let count = 0;
const make = (tag, className, text) => { const n = document.createElement(tag); n.className = className; if (text !== undefined) n.textContent = text; return n; };

export function createActionConfirmation({ title, body, changes = [], confirmLabel = "Confirm", cancelLabel = "Cancel", destructive = false, fields = [], review }) {
  const el = make("div", "kx-action-confirmation"), heading = make("p", "kx-action-confirmation-title", title), footer = make("div", "kx-action-confirmation-actions"), result = make("p", "kx-action-confirmation-result");
  heading.id = `kx-action-confirmation-${++count}`; el.tabIndex = -1; el.dataset.state = "waiting"; el.dataset.announce = `Needs your answer: ${title}`;
  el.setAttribute("role", "group"); el.setAttribute("aria-labelledby", heading.id); result.setAttribute("role", "status");
  const words = make("p", "kx-action-confirmation-body"), list = make("dl", "kx-action-confirmation-changes"), form = make("div", "kx-action-confirmation-fields"), question = make("p", "kx-action-confirmation-missing"), inputs = new Map();
  let missing = ""; question.id = `${heading.id}-missing`; question.setAttribute("role", "status");
  el.append(heading, words); if (fields.length) el.append(question, form); el.append(list);
  for (const { name, label, options, value = "", placeholder } of fields) {
    const row = make("label", ""), input = make(options ? "select" : "input", options ? "kx-select" : "kx-input"), groups = new Map();
    if (options) {
      if (placeholder) input.append(new Option(placeholder, ""));
      for (const o of options) {
        if (o.group && !groups.has(o.group)) { const g = Object.assign(document.createElement("optgroup"), { label: o.group }); groups.set(o.group, g); input.append(g); }
        (groups.get(o.group) ?? input).append(new Option(o.label, o.value));
      }
    } else { input.autocomplete = "off"; input.maxLength = 200; if (placeholder) input.placeholder = placeholder; }
    input.value = value; input.addEventListener(options ? "change" : "input", () => look(name)); inputs.set(name, input); row.append(make("span", "", label), input); form.append(row);
  }
  const values = () => Object.fromEntries([...inputs].map(([k, i]) => [k, i.value]));
  function write({ title, body = "", changes = [] }) {
    heading.textContent = title; words.textContent = body; words.hidden = !body; list.replaceChildren(); list.hidden = !changes.length;
    for (const { label, from, to } of changes) {
      const row = make("div", ""), value = make("dd", "");
      if (from) { const was = make("span", "kx-action-confirmation-from", from); value.append(was, make("span", "kx-action-confirmation-sr", " changes to "), Object.assign(make("span", "", " → "), { ariaHidden: "true" })); }
      value.append(make("span", "", to)); row.append(make("dt", "", label), value); list.append(row);
    }
  }
  const button = (label, intent) => { const b = make("button", "kx-btn", label); b.type = "button"; b.dataset.intent = intent; b.dataset.size = "sm"; footer.append(b); return b; };
  const yes = button(confirmLabel, destructive ? "danger" : "primary"), no = button(cancelLabel, "secondary");
  el.append(footer, result);
  function look(changed) {
    if (el.dataset.state !== "waiting") return;
    if (!review) { write({ title, body, changes }); return; }
    const now = review(values(), changed); for (const [k, v] of Object.entries(now.values ?? {})) if (inputs.get(k).value !== v) inputs.get(k).value = v;
    write(now); missing = now.missing || ""; if (question.textContent !== missing) question.textContent = missing;
    yes.textContent = now.confirmLabel || confirmLabel; el.dataset.announce = `Needs your answer: ${missing || now.title}`; yes.setAttribute("aria-disabled", String(!!missing));
    for (const [k, i] of inputs) { const bad = !!missing && !!now.wrong?.includes(k); i.setAttribute("aria-invalid", String(bad)); if (bad) i.setAttribute("aria-describedby", question.id); else i.removeAttribute("aria-describedby"); }
  }

  let decide; const decision = new Promise((r) => { decide = r; });
  function settle(state, text) {
    if (el.dataset.state !== "waiting" && el.dataset.state !== "working") return;
    const held = footer.contains(document.activeElement) || form.contains(document.activeElement);
    el.dataset.state = state; delete el.dataset.announce; form.remove(); question.remove(); footer.remove(); result.textContent = text;
    if (held) el.focus({ preventScroll: true });
  }
  function answer(approved) {
    if (el.dataset.state !== "waiting") return false;
    if (approved && missing) { ([...inputs.values()].find((i) => i.getAttribute("aria-invalid") === "true") ?? el).focus(); return false; }
    if (approved) { for (const i of inputs.values()) i.disabled = true; el.dataset.state = "working"; yes.setAttribute("aria-busy", "true"); yes.setAttribute("aria-disabled", "true"); no.setAttribute("aria-disabled", "true"); }
    else settle("cancelled", "Cancelled. Nothing was changed.");
    decide(approved); el.dispatchEvent(new CustomEvent("kx-action-decision", { bubbles: true, detail: { approved } })); return true;
  }
  yes.addEventListener("click", () => answer(true)); no.addEventListener("click", () => answer(false));
  look();
  return { el, decision, settle, get values() { return values(); }, refresh: () => look(), approve: () => answer(true) };
}
