/**
 * Kinetic — Prompt Suggestions.
 * createPromptSuggestions(prompts, { label }) makes the list from strings or { label, prompt } pairs, for example to
 * attach follow-up questions to a reply. Conversation asks the pressed one ([data-prompt]); without Conversation,
 * listen for clicks on [data-prompt] yourself.
 */
export function createPromptSuggestions(prompts, { label = "Suggested questions" } = {}) {
  const list = document.createElement("ul"); list.className = "kx-prompt-suggestions"; list.setAttribute("role", "list"); list.setAttribute("aria-label", label);
  for (const p of prompts) {
    const item = document.createElement("li"), button = document.createElement("button"), shown = p.label ?? p;
    button.type = "button"; button.className = "kx-prompt-suggestion"; button.textContent = shown; button.dataset.prompt = p.prompt ?? shown;
    item.append(button); list.append(item);
  }
  return list;
}
