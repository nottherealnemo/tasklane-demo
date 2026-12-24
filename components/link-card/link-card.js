/**
 * Kinetic — Link Card behavior.
 * A card for a web address, made only from the address itself: a browser cannot read another site's title or
 * picture, so the card never pretends to. A few well-known services can also be shown in place. Nothing is
 * requested from them until the person presses the button, and what they send runs in a sandboxed frame.
 *
 *   createLinkCard(address)   a card, or null when the address is not a plain http(s) one
 *   linkOf(address)           a URL for an http(s) address, else null (javascript:, data:, file: …)
 *   embedOf(url)              { service, what, src, verb } for a service that can be shown in place, else null
 *
 * Or as markup: .kx-link-card[data-kx-link-card][data-url="https://…"] left empty; initLinkCards(root) fills it.
 */
const OUT = `<svg data-lucide="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>`;
const PLAY = `<svg data-lucide="play" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/></svg>`;

export function linkOf(address) {
  let url; try { url = new URL(address); } catch { return null; }
  return ["http:", "https:"].includes(url.protocol) && url.hostname ? url : null;
}

/* Each address is taken apart and a new one is built from the checked id, so nothing else of it reaches the frame. */
const SERVICES = [
  { service: "YouTube", what: "YouTube video", verb: "Play here", hosts: ["youtube.com", "m.youtube.com", "youtu.be", "youtube-nocookie.com"], src(url) {
    const [, first, second] = url.pathname.split("/"), id = url.hostname.endsWith("youtu.be") ? first : first === "watch" ? url.searchParams.get("v") : ["shorts", "embed", "live"].includes(first) && second;
    const [, h, m, s] = (url.searchParams.get("t") || url.searchParams.get("start") || "").match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/) || [], start = (h || 0) * 3600 + (m || 0) * 60 + +(s || 0);
    return /^[\w-]{11}$/.test(id || "") && `https://www.youtube-nocookie.com/embed/${id}${start ? `?start=${start}` : ""}`;
  } },
  { service: "Vimeo", what: "Vimeo video", verb: "Play here", hosts: ["vimeo.com"], src(url) {
    const [, id, key] = url.pathname.match(/^\/(\d+)(?:\/([0-9a-f]+))?\/?$/) || []; return id && `https://player.vimeo.com/video/${id}?dnt=1${key ? `&h=${key}` : ""}`;
  } },
  { service: "Loom", what: "Loom recording", verb: "Play here", hosts: ["loom.com"], src(url) {
    const id = url.pathname.match(/^\/share\/([0-9a-f]{32})\/?$/)?.[1]; return id && `https://www.loom.com/embed/${id}`;
  } },
  { service: "Figma", what: "Figma file", verb: "Show here", hosts: ["figma.com"], src(url) {
    const [, kind, key] = url.pathname.match(/^\/(design|file|proto|board|slides)\/([A-Za-z0-9]{10,64})(?:\/|$)/) || [], node = url.searchParams.get("node-id");
    return key && `https://embed.figma.com/${kind === "file" ? "design" : kind}/${key}?embed-host=kinetic${/^\d+[-:]\d+$/.test(node || "") ? `&node-id=${node.replace(":", "-")}` : ""}`;
  } }
];
export function embedOf(url) {
  const host = url.hostname.replace(/^www\./, ""), found = url.protocol === "https:" && SERVICES.find((s) => s.hosts.includes(host)), src = found && found.src(url);
  return src ? { service: found.service, what: found.what, verb: found.verb, src } : null;
}

function fill(card, url) {
  const embed = embedOf(url), host = url.hostname.replace(/^www\./, ""), rest = `${url.host.replace(/^www\./, "")}${url.pathname === "/" ? "" : url.pathname}${url.search}${url.hash}`;
  card.dataset.kxWired = "true";
  card.innerHTML = `<div class="kx-link-card-row"><a class="kx-link-card-link" target="_blank" rel="noopener noreferrer"><span class="kx-link-card-title"></span><span class="kx-link-card-address"></span></a></div>`;
  const row = card.firstChild, link = row.firstChild;
  link.href = url.href; link.firstChild.textContent = embed ? embed.what : host; link.lastChild.textContent = rest;
  link.insertAdjacentHTML("beforeend", `<span class="kx-link-card-out">${OUT}</span>`);
  if (!embed) return;
  const button = document.createElement("button"), from = new URL(embed.src).hostname;
  button.type = "button"; button.className = "kx-btn"; button.dataset.intent = "secondary";
  const label = (open) => { button.innerHTML = open ? "Close" : `${embed.verb.startsWith("Play") ? PLAY : ""}${embed.verb}`; button.setAttribute("aria-expanded", String(open)); button.title = open ? "" : `Loads from ${from}`; };
  label(false); row.append(button);
  button.addEventListener("click", () => {
    const open = card.querySelector(".kx-link-card-frame");
    if (open) { open.remove(); label(false); return; } // takes the frame away, so it stops
    const frame = document.createElement("iframe");
    frame.className = "kx-link-card-frame"; frame.title = embed.what;
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation"); // same-origin is the service's own origin, never this page's
    frame.allow = "fullscreen; encrypted-media; picture-in-picture"; frame.referrerPolicy = "strict-origin-when-cross-origin"; // YouTube refuses to play without it
    frame.src = embed.src; card.append(frame); label(true);
    card.dispatchEvent(new CustomEvent("kx-link-card-embed", { bubbles: true, detail: { service: embed.service, src: embed.src } }));
  });
}

export function createLinkCard(address) {
  const url = linkOf(address); if (!url) return null;
  const card = document.createElement("div"); card.className = "kx-link-card"; fill(card, url); return card;
}

export function initLinkCards(root = document) {
  for (const card of root.querySelectorAll(".kx-link-card[data-kx-link-card]")) {
    const url = card.dataset.kxWired !== "true" && linkOf(card.dataset.url); if (url) fill(card, url);
  }
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initLinkCards());
  } else {
    initLinkCards();
  }
}
