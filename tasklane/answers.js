/* What the assistant answers. A script, not a model: it looks for words it knows in the question and reads the answer from the demo's data of that moment.
   answer(prompt, v, { page, last }) gets only what the role may see (view() in roles.js), never the tasks themselves, and gives back plain data:
     doing    what it says while it looks            text     Markdown, with every text from the data made harmless by say()
     sources  [{ key, note }]                        uses     { key: how much of that task the answer tells }, see level() in roles.js
     notice   { title, body }, what the role does not allow, without naming what is behind it
     action   { key, set, was } or { key, say }      what it offers to do; assistant.js asks first and checks the permission again
     follow   questions to go on with                about    the task or request it was about, for "this" and "it" in the next question
   page: the task or request that is open. last: the one of the answer before. Keys in uses and about: HAR-4, REQ-1 for a request, SYNC-1 for a post on Sync. */
import { ME, TODAY, FIRST, LAST, DEPTS, PROJECTS, STATUS, PRIO, team, people, me, day, fmt, statusName, prioName } from "./data.js";
import { ROLES } from "./roles.js";

export const flat = s => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").replace(/[’‘]/g, "'").toLowerCase();
export const say = s => String(s).replace(/[*`]/g, "").replace(/\[/g, "(").replace(/\]/g, ")").replace(/https?:\/\//gi, "").replace(/\s+/g, " ").trim(); // no marks and no addresses: it is somebody's text, not the assistant's
const many = (n, one, more = `${one}s`) => `${n || "no"} ${n === 1 ? one : more}`, big = s => s[0].toUpperCase() + s.slice(1);
export const list = a => a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`;
const full = n => fmt(n, { month: "long", day: "numeric" }), dated = n => n === TODAY ? "today" : n === TODAY + 1 ? "tomorrow" : full(n);
const whoIs = id => id === ME ? "you" : say(people[id][0]), first = t => `**${say(t.title)}**`, linked = t => `[${say(t.title)}](task.html?task=${t.key})`; // a short answer links the task in its words, a list of tasks has cards
const dueOf = t => t.done ? "Completed" : t.late ? `Due ${fmt(t.due)}, ${many(TODAY - t.due, "day")} late` : `Due ${t.due === TODAY ? "today" : t.due === TODAY + 1 ? "tomorrow" : fmt(t.due)}`;
const waitsOf = t => list(t.waits.map(w => w.key ? w.key : `a ${w.dept} task`));
const byDue = (a, b) => a.due - b.due, SHOWN = 5;

/* ---- what a question is about ---- */
const has = (p, words) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, "u").test(p), literal = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const DEPT = { "Pre-sales solutions": "pre-?\\s?sales(?: solutions)?|solutions team", "Partner management": "partner management|partner team|partnerships?", "Customer success": "customer success|success team", Sales: "sales", Delivery: "delivery", Marketing: "marketing", Finance: "finance" };
const PROJECT = { "Harlow Retail CRM": "harlow(?: retail)?(?: crm)?", "Support Assistant": "support assistant", "Partner renewals": "partner renewals|renewals", "Autumn campaign": "(?:autumn )?campaign", "Brightwater Clinics": "brightwater(?: clinics)?", "Orchard Foods ERP": "orchard(?: foods)?(?: erp)?" };
const SMALL = new Set("a an and are as at by can do does for from give hand has have how i in is it its me move my of on or our set show tell the there this to up was we what when which who why will with you about status update draft write task due done late blocked price cost margin please change mark make".split(" "));
const words = s => flat(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1 && !SMALL.has(w));
/* A task by its number, its title, or most of the words of its title. several: it could be one of these. */
function taskIn(p, v, { page, last }) {
  const key = p.match(/(?<![\p{L}\p{N}])([a-z]{3})[- ]?(\d{1,6})(?![\p{L}\p{N}])/u), code = key?.[1].toUpperCase();
  if (key && PROJECTS.some(x => x.code === code)) { const k = `${code}-${+key[2]}`, t = v.tasks.find(t => t.key === k); return { t, key: k, rest: p.replace(key[0], " ") }; }
  const whole = v.tasks.filter(t => flat(t.title).length > 3 && has(p, literal(flat(t.title)))).sort((a, b) => b.title.length - a.title.length)[0]; if (whole) return { t: whole, rest: p.replace(flat(whole.title), " ") };
  const asked = new Set(words(p)), near = v.tasks.map(t => { const own = [...new Set(words(t.title))], hits = own.filter(w => asked.has(w)); return { t, hits, part: hits.length / own.length }; }).filter(x => x.hits.length > 1 && x.part >= .6).sort((a, b) => b.part - a.part || b.hits.length - a.hits.length);
  if (near.length && !(near[1]?.part === near[0].part && near[1].hits.length === near[0].hits.length)) return { t: near[0].t, rest: near[0].hits.reduce((s, w) => s.replace(w, " "), p) };
  if (near.length) return { several: near.filter(x => x.part === near[0].part).map(x => x.t), rest: p };
  if (/\b(?:it|that|this(?! (?:week|month|year|quarter|project|department|team)\b))\b/.test(p)) { const k = /\bthis\b/.test(p) && page || last || page, t = v.tasks.find(t => t.key === k); if (k) return { t, key: k, rest: p.replace(/\b(this|that|it)( task)?\b/, " ") }; }
  return { rest: p };
}
const personIn = p => Object.keys(team).find(id => { const n = flat(people[id][0]); return has(p, literal(n)) || has(p, literal(n.split(" ")[0])) || has(p, literal(flat(team[id].name))); }) || (has(p, "me|myself") ? ME : "");
const deptIn = (p, v) => has(p, "(?:my|our) (?:department|team)") ? v.mine[0] : DEPTS.find(d => has(d === "Sales" ? p.replace(/pre-?\s?sales/g, " ") : p, DEPT[d])) || "";
const projectIn = p => PROJECTS.find(x => has(p, PROJECT[x.name] || literal(flat(x.name))))?.name || "";

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"], MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], NUMBER = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10 };
const dow = n => (n + 4) % 7, endOfWeek = () => TODAY + 6 - (dow(TODAY) - me.week + 7) % 7;
/* A day someone names; from: what "by three days" counts from. 0 if there is none, NaN if there is no such day. */
function dayIn(p, from) {
  const m = p.match(/\b(\d{4}-\d{2}-\d{2})\b/); if (m) return day(m[1]);
  const by = p.match(/\bby (\d{1,3}|a|an|one|two|three|four|five|six|seven|ten) (day|week)s?\b/) || p.match(/\b(\d{1,3}|a|an|one|two|three|four|five|six|seven|ten) (day|week)s? later\b/); if (by) return from + (NUMBER[by[1]] ?? +by[1]) * (by[2] === "week" ? 7 : 1) * (has(p, "earlier|forward") ? -1 : 1);
  if (has(p, "today")) return TODAY; if (has(p, "tomorrow")) return TODAY + 1; if (has(p, "next week")) return endOfWeek() + 1;
  const named = p.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})(?:st|nd|rd|th)?\b/), turned = p.match(/\b(\d{1,2})(?:st|nd|rd|th)?(?: of)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/), [mon, d] = named ? [named[1], named[2]] : turned ? [turned[2], turned[1]] : [];
  if (mon) { const text = `2026-${String(MONTHS.indexOf(mon) + 1).padStart(2, "0")}-${d.padStart(2, "0")}`, n = day(text); return Number.isNaN(n) || new Date(n * 864e5).getUTCDate() !== +d ? NaN : n; }
  const w = WEEKDAYS.findIndex(w => has(p, w)); return w < 0 ? 0 : TODAY + ((w - dow(TODAY) + 7) % 7 || 7);
}

/* ---- answers ---- */
export const HELP = ["What is blocked?", "What is due this week?", "What changed since yesterday?"];
const PLACES = { "requests.html": ["Which requests wait for us?", "What did we ask for?", "Which requests are late?"], "sync.html": ["What is new on Sync?", "Who is blocked on Sync?", "Who needs help?"] };
export function starters(v, page, place) { // place: the page's file name
  if (Object.hasOwn(PLACES, place)) return [...PLACES[place], ...HELP.slice(0, 2)];
  if (page && v.tasks.some(t => t.key === page && t.level > 1)) return ["Tell me about this task", "Draft an update on this task", ...HELP.slice(0, 2)];
  const mine = v.tasks.filter(t => t.who === ME && !t.done).sort(byDue)[0];
  return [...HELP, `What is ${v.mine.includes("Delivery") ? "Sales" : "Delivery"} doing?`, ...v.role === "exec" ? ["What is the margin of the year-end offer?"] : mine ? [`Draft an update on ${mine.key}`] : []];
}
/* What the role does not show. It names the department, never the task. */
const closedNotice = (v, d) => ({ title: d ? `The tasks of ${d} are not open to your role` : "Not all of this is open to your role", body: `As ${ROLES[v.role].a} you see ${list(v.mine)}, the tasks you have and the ones you asked for. Of ${d ? "this department" : "other departments"} you see totals.` });
const moneyNotice = (v, n) => n === 4 ? { title: "Margins and discounts are not open to your role", body: "In this demo only executives see margins, vendor discounts and rebates." } : { title: "These prices are not open to your role", body: v.role === "member" ? "As a member you see prices on tasks assigned to you." : `As a department lead you see prices on tasks of ${list(v.mine)}, and on your own.` };

/* The first of them as cards, the rest as a number. */
function cards(tasks, note = t => `${big(whoIs(t.who))} · ${dueOf(t)}`, n = 1, what = "") {
  const some = tasks.slice(0, SHOWN); return { sources: some.map(t => ({ key: t.key, note: note(t) })), uses: Object.fromEntries(some.map(t => [t.key, n])), more: tasks.length > SHOWN ? `\n\nBelow are ${SHOWN} of the ${tasks.length}${what}.` : "" };
}
function scopeOf(p, v) {
  const who = personIn(p) || (has(p, "my|i|am i|do i|i'm") && !has(p, "my (?:department|team)") ? ME : ""), dept = deptIn(p, v), project = projectIn(p);
  const all = v.tasks.filter(t => (!who || t.who === who) && (!dept || t.dept === dept) && (!project || t.project === project));
  const shut = [...v.closed.values()], closed = who === ME ? false : dept ? shut.includes(dept) : project ? v.closedProjects.has(project) : who ? team[who].depts.some(d => shut.includes(d)) : false;
  const late = dept && !who && !project && v.depts[dept].late; // a total, which every role may know
  return { who, dept, project, all, closed, none: closed ? "that you can see " : "", but: closed && late ? ` In all, ${dept} has ${many(late, "late task")}.` : "", named: !!(who || dept || project), notice: closed ? closedNotice(v, dept) : undefined,
    of: [who === ME ? "of yours" : who ? `with ${whoIs(who)}` : "", dept ? `in ${dept}` : "", project ? `in ${project}` : ""].filter(Boolean).join(" ") || (v.role === "exec" ? "in all departments" : "in what you can see") };
}

function blocked(p, v) {
  const s = scopeOf(p, v), found = s.all.filter(t => t.waits.length).sort(byDue), top = found[0], doing = "Looking for work that waits";
  if (!top) return { doing, text: `Nothing ${s.none}${s.of} is waiting for another task.`, notice: s.notice };
  const w = top.waits[0], c = cards(found, t => `${big(whoIs(t.who))} · ${dueOf(t)} · waits for ${waitsOf(t)}`); for (const t of found.slice(0, SHOWN)) for (const x of t.waits) if (x.key) c.uses[x.key] ??= 1;
  return { doing, text: `**${big(many(found.length, "task"))}** ${s.of} ${found.length === 1 ? "waits" : "wait"} for other work. The most pressing is ${first(top)}, ${top.late ? `due since ${full(top.due)}` : `due ${dated(top.due)}`}. It waits for ${w.key ? `${first(w)}, which ${w.who === ME ? "you have" : `${whoIs(w.who)} has`} due ${dated(w.due)}` : `a task in ${w.dept} that is not open to your role`}.${c.more}`,
    ...c, notice: s.notice, about: top.key, follow: [`Tell me about ${top.key}`, ...w.key ? [`Tell me about ${w.key}`] : []] };
}
function due(p, v) {
  const s = scopeOf(p, v), open = s.all.filter(t => !t.done).sort(byDue), week = endOfWeek(), days = +p.match(/next (\d{1,2}) days/)?.[1] || 7;
  const [from, to, name] = has(p, "today") ? [TODAY, TODAY, "today"] : has(p, "tomorrow") ? [TODAY + 1, TODAY + 1, "tomorrow"] : has(p, "next week") ? [week + 1, week + 7, `next week, ${full(week + 1)} to ${full(week + 7)}`] : has(p, "this month") ? [TODAY, day("2026-10-31"), "until the end of October"]
    : has(p, "this week|my week|the week") ? [TODAY, week, `this week, until ${full(week)}`] : [TODAY, TODAY + days, `in the next ${days} days`];
  const late = open.filter(t => t.late), only = has(p, "late|overdue|behind|missed") && !has(p, "due|week|today|tomorrow"), found = only ? late : open.filter(t => t.due >= from && t.due <= to), doing = only ? "Looking for late work" : "Looking at due dates";
  const also = !only && late.length ? ` ${big(many(late.length, "task"))} ${late.length === 1 ? "is" : "are"} already late${late.length > 2 ? "" : `: ${list(late.map(first))}`}.` : "", shown = only ? found : [...found, ...late], c = cards(shown);
  if (!also) for (const t of late.slice(0, 2)) c.uses[t.key] = 1;
  const text = only ? found.length ? `**${big(many(found.length, "task"))}** ${s.of} ${found.length === 1 ? "is" : "are"} late. ${first(found[0])} has waited longest, since ${full(found[0].due)}.` : `Nothing ${s.none}${s.of} is late.${s.but}` : `**${big(many(found.length, "task"))}** ${s.none}${s.of} ${found.length === 1 ? "is" : "are"} due ${name}.${also || s.but}`;
  return { doing, text: text + c.more, ...c, notice: s.notice, about: shown.length === 1 ? shown[0].key : "", follow: found.some(t => t.waits.length) ? ["What is blocked?"] : [] };
}
function changed(p, v) {
  const s = scopeOf(p, v), week = has(p, "week|lately|recently"), most = has(p, "today") ? 0 : week ? 7 : 1, name = most === 0 ? "today" : most === 1 ? "since yesterday" : "in the last 7 days";
  const found = v.news.filter(f => f.days <= most && (!s.who || f.who === s.who) && (!s.dept || (f.dept ? f.dept === s.dept : team[f.who].depts.includes(s.dept))) && (!s.project || f.project === s.project)), some = found.slice(0, 6), doing = "Reading the activity";
  if (!found.length) return { doing, text: `I see no changes ${s.named ? s.of : "in what you can see"} ${name}.`, notice: s.notice, follow: [...most < 7 ? ["What changed in the last week?"] : [], "What is new on Sync?"] };
  return { doing, text: `${found.length > some.length ? `The latest ${some.length} of **${found.length} changes** ${name}` : `**${big(many(found.length, "change"))}** ${name}`}${s.named ? `, ${s.of}` : ""}:\n\n${some.map(f => `- ${say(f.text)}: ${f.key ? `[${say(f.title)}](task.html?task=${f.key})` : say(f.title)}. ${f.when}`).join("\n")}\n\nAll of it is on the [Activity page](activity.html).`,
    uses: Object.fromEntries(some.filter(f => f.key).map(f => [f.key, v.tasks.find(t => t.key === f.key).level])), notice: s.notice, follow: ["What is new on Sync?"] };
}
function group(p, v) {
  const s = scopeOf(p, v), open = s.all.filter(t => !t.done).sort(byDue), late = open.filter(t => t.late), now = open.filter(t => t.status !== "todo"), wait = open.filter(t => t.waits.length), name = s.project || s.dept || (s.who === ME ? "You" : whoIs(s.who)), doing = `Reading the work of ${s.who === ME ? "you" : name}`;
  if (s.dept && !s.project && !s.who) {
    const n = v.depts[s.dept], next = now.find(t => !t.late) || open[0], c = cards(now.length ? now : open, undefined, 1, now.length ? " under way" : "");
    return { doing, text: `**${s.dept}** has ${many(n.open, "open task")}${n.late ? `, ${n.late} of them late` : ", none of them late"}, and has completed ${n.done}.${s.closed ? open.length ? ` You can see ${open.length} of the open ones, because you have them or asked for them.` : "" : next ? ` Next up is ${first(next)}, with ${whoIs(next.who)} and due ${dated(next.due)}.${wait.length ? ` ${big(many(wait.length, "task"))} ${wait.length === 1 ? "waits" : "wait"} for other work.` : ""}` : ""}${c.more}`, ...c, notice: s.notice, follow: [`What changed in ${s.dept} this week?`] };
  }
  if (!s.all.length) return { doing, text: s.closed ? `I can’t show you work ${s.of}.` : `There is no work ${s.of}.`, notice: s.notice };
  const c = cards(now.length ? now : open, undefined, 1, now.length ? " under way" : ""), done = s.all.length - open.length, you = s.who === ME;
  return { doing, text: `${name === "You" ? "**You**" : `**${name}**`} ${you ? "have" : "has"} ${many(open.length, "open task")}${s.closed ? " that you can see" : ""}: ${[now.length && `${now.length} under way`, late.length && `${late.length} late`, wait.length && `${wait.length} waiting for other work`].filter(Boolean).join(", ") || "none started yet"}. ${big(many(done, "task"))} ${done === 1 ? "is" : "are"} completed.${late[0] ? ` ${first(late[0])} is the furthest behind, due since ${full(late[0].due)}.` : ""}${c.more}`, ...c, notice: s.notice, follow: wait.length ? [`What is blocked ${s.project ? `in ${s.project}` : you ? "of my work" : `for ${name}`}?`] : [] };
}
function detail(t, v) {
  const n = t.steps?.filter(s => s.done).length, story = t.text?.filter(l => l.k === "p").slice(0, 3).map(l => say(l.text)).join(" "), uses = { [t.key]: t.level }; for (const x of [...t.waits, ...t.holds]) if (x.key) uses[x.key] = 1;
  const asks = v.requests.filter(r => r.task?.key === t.key), post = v.posts.find(u => u.task?.key === t.key && u.text); for (const x of [...asks, ...post ? [post] : []]) uses[x.key] = x.level;
  const lines = [`Status: ${statusName(t.status)}, ${t.done ? `was due ${full(t.due)}` : t.late ? `**${many(TODAY - t.due, "day")} late**, due ${full(t.due)}` : `due ${dated(t.due)}`}`, `With: ${big(whoIs(t.who))}, ${t.dept}`, ...t.steps?.length ? [`Checklist: ${n} of ${t.steps.length} done${n < t.steps.length ? `. Next: ${say(t.steps.find(s => !s.done).t)}` : ""}`] : [],
    ...t.waits.map(w => w.key ? `Waits for: [${say(w.title)}](task.html?task=${w.key}), with ${whoIs(w.who)}, due ${dated(w.due)}` : `Waits for: a task in ${w.dept} that is not open to your role`), ...t.holds.length ? [`Holds up: ${list(t.holds.map(h => `[${h.key}](task.html?task=${h.key})`))}`] : [], ...t.said ? [`Latest comment, ${whoIs(t.said.who)}: “${say(t.said.text)}”`] : [], ...asks.map(r => `Request: ${asked(r)}`), ...post ? [`On Sync, ${whoIs(post.who)}: “${say(post.text)}”`] : []];
  return { doing: `Reading ${t.key}`, text: `${linked(t)}, ${t.key}${story ? `\n\n${story}` : ""}\n\n${lines.map(l => `- ${l}`).join("\n")}`, uses, about: t.key,
    notice: t.level < 2 ? { title: "The details are not open to your role", body: `As ${ROLES[v.role].a} you see titles, people, status and dates of other departments, not descriptions, checklists or comments.` } : t.hidden ? { title: "I left out some amounts", body: moneyNotice(v, t.hidden).body } : undefined, follow: t.level > 1 && !t.done ? [`Draft an update on ${t.key}`] : [] };
}
function money(p, v, hit) {
  const margins = has(p, "margins?|discounts?|rebates?|earn(?:s|ed)?|profits?"), kind = margins ? 4 : 3, what = margins ? "margins or discounts" : "prices", doing = margins ? "Looking for margins" : "Looking for prices";
  if (margins && v.role !== "exec") return { doing, text: "I can’t tell you about margins or discounts.", notice: moneyNotice(v, 4), about: hit.t?.key, uses: hit.t ? { [hit.t.key]: 1 } : {} };
  const s = scopeOf(p, v), named = p.match(/rebate|budget|discount|margin/)?.[0], like = named ? v.tasks.filter(t => flat([t.title, ...t.about || []].join(" ")).includes(named)) : [], pool = hit.t ? [hit.t, ...v.tasks.filter(t => t.parent === hit.t.key)] : s.named ? s.all : like.length ? like : null;
  if (!pool) return { doing, text: `Which one? I look ${what} up by task, project or department.`, follow: PROJECTS.slice(0, 3).map(x => `What ${margins ? "margins and discounts are there" : "are the prices"} in ${x.name}?`) };
  const rank = t => (t.about?.includes("Pricing") ? 0 : 1), found = pool.filter(t => t.money?.some(m => m.level === kind)).sort((a, b) => rank(a) - rank(b) || byDue(a, b)).slice(0, 4), shut = Math.max(0, ...pool.map(t => t.level < kind ? kind : t.hidden || 0)), of = hit.t ? `on ${first(hit.t)}` : s.of;
  const notice = shut ? shut === 4 && found.length ? { title: "I left out margins and discounts", body: moneyNotice(v, 4).body } : moneyNotice(v, shut) : s.notice;
  if (!found.length) return { doing, text: shut || s.closed ? `I can’t show you ${what} ${of}.` : `I found no ${what} ${of}.`, notice, about: hit.t?.key, uses: hit.t ? { [hit.t.key]: 1 } : {} };
  return { doing, text: `This is what the tasks say about ${what} ${of}:\n\n${found.map(t => `${linked(t)}, ${t.key}\n${t.money.filter(m => m.level === kind).slice(0, 8).map(m => `- ${say(m.text)}`).join("\n")}${t.money.filter(m => m.level === kind).length > 8 ? "\n- and more, on the task" : ""}`).join("\n\n")}`, uses: Object.fromEntries(found.map(t => [t.key, kind])), notice, about: found.length === 1 ? found[0].key : "" };
}
function week(p, v) {
  const s = scopeOf(`${p} my`, v), open = s.all.filter(t => !t.done).sort(byDue), end = endOfWeek(), late = open.filter(t => t.late), soon = open.filter(t => !t.late && t.due <= end), next = open.filter(t => t.due > end && t.due <= end + 7), wait = open.filter(t => t.waits.length), asks = v.requests.filter(r => r.status === "waiting" && v.mine.includes(r.to)), c = cards([...late, ...soon, ...next]);
  for (const x of [...wait, ...asks]) c.uses[x.key] ??= 1;
  return { doing: "Reading your tasks", text: `Your week, until ${full(end)}:\n\n- Late: ${late.length ? list(late.map(first)) : "nothing"}\n- Still due this week: ${soon.length ? list(soon.map(first)) : "nothing"}\n- Due next week: ${next.length ? list(next.map(first)) : "nothing"}\n- Waiting for others: ${wait.length ? list(wait.map(t => t.key)) : "nothing"}\n- Requests to answer: ${asks.length ? list(asks.map(toRequest)) : "none"}${c.more}`, ...c, follow: ["Draft an update on my work", ...wait.length ? ["What is blocked of my work?"] : []] };
}
/* ---- requests and Sync ---- */
const toRequest = r => `[${say(r.title)}](requests.html#${r.key})`, STATE = { waiting: "waiting for an answer", accepted: "accepted", progress: "in progress", done: "done", declined: "declined", withdrawn: "withdrawn" };
const neededBy = r => r.late ? `needed by ${full(r.due)}, ${many(TODAY - r.due, "day")} late` : `needed by ${dated(r.due)}`;
const asked = r => `${toRequest(r)}, ${r.from} to ${r.to}, ${STATE[r.status]}${r.who ? `, with ${whoIs(r.who)}` : ""}${r.open ? `, ${neededBy(r)}` : ""}`;
const usesOf = l => Object.fromEntries(l.map(x => [x.key, x.level]));
const shutNotice = (v, what) => ({ title: `Not all ${what} are open to your role`, body: `As ${ROLES[v.role].a} you see the ${what} of ${list(v.mine)}, your own, and those about tasks you may read. Of the rest you see totals.` });
const hiddenNotice = (v, l, what) => l.some(x => x.hidden) ? { title: "I left out some amounts", body: moneyNotice(v, Math.max(...l.map(x => x.hidden || 0))).body } : l.some(x => x.level < 2) ? { title: `Not all ${what} are open to your role in full`, body: `As ${ROLES[v.role].a} you see departments, people, status and dates of what other departments ask and post, not the texts.` } : undefined;
/* A request by its number, its whole title, or as "this" and "it". */
function requestIn(p, v, { page, last }, hit) {
  const n = p.match(/(?<![\p{L}\p{N}])req[- ]?(\d{1,15})(?!\p{N})/u); if (n) return `REQ-${+n[1]}`; if (hit.key) return "";
  const named = v.requests.filter(r => flat(r.title).length > 3 && has(p, literal(flat(r.title))) && (has(p.replace(flat(r.title), " "), "request") || hit.t?.title !== r.title)).sort((a, b) => b.title.length - a.title.length)[0]; if (named) return named.key;
  if (hit.t || hit.several || !/\b(?:it|that|this(?! (?:week|month|year|quarter|project|department|team|task)\b))\b/.test(p)) return ""; const k = /\bthis\b/.test(p) && page || last || page; return k?.startsWith("REQ-") ? k : "";
}
function requestDetail(key, v) {
  const r = v.requests.find(r => r.key === key), doing = `Reading ${key}`;
  if (!r) return v.shutRequests.has(key) ? { doing: "Checking your role", text: `I can’t show you ${key}.`, notice: shutNotice(v, "requests") } : { doing: `Looking for ${key}`, text: `There is no request ${key}. It may have been taken back, or the number is wrong.` };
  const lines = [`Status: ${STATE[r.status]}${r.open ? `, ${neededBy(r)}` : ""}`, `From: ${r.from}, asked by ${whoIs(r.by)}`, `To: ${r.to}, ${r.who ? `with ${whoIs(r.who)}` : "with nobody yet"}`, ...r.reason ? [`Reason: “${say(r.reason)}”`] : [], ...r.task ? [`Task: ${r.task.key ? linked(r.task) : `one in ${r.task.dept} that is not open to your role`}`] : [], `Last change: ${r.when}`];
  return { doing, text: `${toRequest(r)}, ${r.key}${r.text ? `\n\n${say(r.text)}` : ""}\n\n${lines.map(l => `- ${l}`).join("\n")}`, uses: { [r.key]: r.level, ...r.task?.key && { [r.task.key]: 1 } }, about: r.key, notice: hiddenNotice(v, [r], "requests"), follow: r.task?.key ? [`Tell me about ${r.task.key}`] : [] };
}
function asksFor(p, v, hit) {
  const doing = "Reading the requests", us = has(p, "us|we|our|ours"), I = has(p, "i|my|me"), who = personIn(p.replace(/\b(me|myself)\b/g, " ")), dept = deptIn(p, v), project = hit.t ? "" : projectIn(p), name = dept && DEPT[dept], mine = d => v.mine.includes(d);
  /* Which way it goes. "to us", "wait for Finance" and "ask Finance" mean who is asked; "did we ask", "from Sales" and "Sales asked" who asks. */
  const to = d => has(p, `(?:to|for|of|asks?|asked|asking) (?:the )?(?:${d})`) && !has(p, `(?:did|does|do|have|has) (?:the )?(?:${d}) (?:ask|asked|request|requested)`), by = d => has(p, `(?:from|by) (?:the )?(?:${d})|(?:${d})(?: have| has)? (?:ask|asks|asked|request|requested|want|wants|need|needs|sent)`), OURS = "us|our (?:department|team|answer)|my (?:department|team)";
  const inUs = has(p, `(?:to|for|of|ask|asks|asked|asking|on) (?:${OURS})|(?:we|i) (?:have to |must |should |need to )?answer`), outUs = !inUs && has(p, "we ask(?:ed)?|we (?:have )?(?:sent|requested)|(?:from|by) (?:us|our department|our team)|our requests"), byMe = has(p, "i ask(?:ed)?|i (?:have )?(?:sent|requested)|my requests|from me|by me");
  const toDept = !!dept && !(mine(dept) && inUs) && to(name), fromDept = !!dept && !toDept && by(name);
  let list_ = v.requests.filter(r => (!hit.t || r.task?.key === hit.t.key) && (!project || r.project === project) && (!who || [r.by, r.who].includes(who)) && (!dept || (toDept ? r.to === dept : fromDept ? r.from === dept : [r.from, r.to].includes(dept))) && (!inUs || mine(r.to)) && (!outUs || mine(r.from)) && (!byMe || r.by === ME) && (inUs || outUs || byMe || dept || !(us || I) || mine(r.from) || mine(r.to) || [r.by, r.who].includes(ME)));
  const state = has(p, "declined|refused|rejected") ? "declined" : has(p, "withdrawn|withdrew") ? "withdrawn" : has(p, "done|finished|completed") ? "done" : has(p, "accepted") ? "accepted" : has(p, "in progress|started|under way") ? "progress" : has(p, "waits?|waiting|unanswered|not answered|answer|pending") ? "waiting" : "", late = has(p, "late|overdue|behind"), all = has(p, "all|every|ever");
  const until = has(p, "today") ? TODAY : has(p, "tomorrow") ? TODAY + 1 : has(p, "this week") ? endOfWeek() : 0;
  list_ = list_.filter(r => (state ? r.status === state : all || r.open) && (!late || r.late) && (!until || r.due <= until)).sort((a, b) => b.open - a.open || a.due - b.due);
  const of = [hit.t ? `about ${hit.t.key}` : project ? `about ${project}` : "", who ? `with ${whoIs(who)} on it` : "", inUs ? `to ${list(v.mine)}` : outUs ? `from ${list(v.mine)}` : byMe ? "from you" : "", dept && !(mine(dept) && (inUs || outUs)) ? `${toDept ? "to" : fromDept ? "from" : "to or from"} ${dept}` : ""].filter(Boolean).join(" "), kind = [late ? "late" : "", state ? STATE[state] : all || late ? "" : "open", until ? `needed by ${dated(until)}` : ""].filter(Boolean).join(", ");
  const shut = v.shutRequests.size && !inUs && !outUs && !byMe && !(dept && mine(dept)), some = list_.slice(0, SHOWN), total = shut && dept && !state && !late && !project && !who && !hit.t ? ` In all, ${v.asks[dept].to} open ${v.asks[dept].to === 1 ? "request goes" : "requests go"} to ${dept} and ${v.asks[dept].from} ${v.asks[dept].from === 1 ? "comes" : "come"} from there.` : "";
  const notice = shut ? shutNotice(v, "requests") : undefined, what = [of, kind && `(${kind})`].filter(Boolean).join(" ");
  if (!some.length) return { doing, text: `I see no requests${what && ` ${what}`}.${total}`, notice, follow: state || late ? ["Which requests are open?"] : [] };
  return { doing, text: `**${big(many(list_.length, "request"))}**${shut ? " that you can see" : ""}${what && ` ${what}`}:${total}\n\n${some.map(r => `- ${asked(r)}`).join("\n")}\n\n${list_.length > SHOWN ? `These are ${SHOWN} of the ${list_.length}. ` : ""}All requests are on the [Requests page](requests.html).`, uses: usesOf(some), notice, about: list_.length === 1 ? some[0].key : "", follow: some.slice(0, 2).map(r => `Tell me about ${r.key}`) };
}
const NEED = { blocked: "blocked", help: "needs help", update: "" };
const posted = u => `**${u.dept}**, ${whoIs(u.who)}, ${u.when}${NEED[u.kind] ? `, ${u.solved ? "solved" : NEED[u.kind]}${u.from ? ` from ${u.from}` : ""}` : ""}${u.text ? `: “${say(u.text)}”` : ""}${u.hidden ? " (I left out a part with amounts)" : ""}${u.task?.key ? ` (${linked(u.task)})` : ""}${u.offers.length ? ` ${big(list(u.offers.map(whoIs)))} can help.` : ""}`;
function sync(p, v, hit) {
  const doing = "Reading Sync", kind = has(p, "blocked|stuck|blockers?") ? "blocked" : has(p, "help|hand") ? "help" : "", who = personIn(p.replace(/\b(me|myself)\b/g, " ")) || (has(p, "i post(?:ed)?|my posts?|my updates?") ? ME : ""), dept = deptIn(p, v), project = projectIn(p), ours = kind === "help" && has(p, "us|our|we|i"), fresh = !kind && has(p, "new|news|missed|catch me up|since my last visit"), days = has(p, "today") ? 0 : has(p, "yesterday") ? 1 : has(p, "week|lately|recent(?:ly)?") ? 7 : Infinity;
  const inProject = u => u.task?.key && v.tasks.find(t => t.key === u.task.key)?.project === project;
  const found = v.posts.filter(u => (!kind || u.kind === kind && !u.solved) && (!who || u.who === who) && (!dept || [u.dept, u.from].includes(dept)) && (!project || inProject(u)) && (!hit.t || u.task?.key === hit.t.key) && (!ours || !v.mine.includes(u.dept) && (!u.from || v.mine.includes(u.from))) && (!fresh || u.fresh) && u.days <= days), some = found.slice(0, SHOWN);
  const asks = fresh && !who && !hit.t ? v.requests.filter(r => r.fresh && (!dept || [r.from, r.to].includes(dept)) && (!project || r.project === project)) : [], few = asks.slice(0, SHOWN), shut = v.shutPosts && who !== ME && !(dept && v.mine.includes(dept)) || few.length && v.shutRequests.size > 0;
  const of = [hit.t ? `about ${hit.t.key}` : "", project ? `about ${project}` : "", dept ? `from or to ${dept}` : "", who ? `by ${whoIs(who)}` : "", ours ? "that you could help with" : "", fresh ? "new since your last visit" : days === 0 ? "from today" : days === 1 ? "since yesterday" : days === 7 ? "from the last 7 days" : ""].filter(Boolean).join(", "), sum = k => DEPTS.reduce((n, d) => n + v.wall[d][k], 0);
  const total = shut && kind && !who && !project && !hit.t && !ours && days === Infinity ? ` In all, ${dept ? `${dept} has` : "the departments have"} ${many(dept ? v.wall[dept][kind] : sum(kind), "open post")} like that.` : "", notice = shut ? shutNotice(v, "posts") : hiddenNotice(v, some, "posts"), what = { blocked: "post that says a department is blocked", help: "post that asks for help", "": "post" }[kind], more = { blocked: "posts that say a department is blocked", help: "posts that ask for help", "": "posts" }[kind];
  if (!some.length && !few.length) return { doing, text: `I see no ${more} on Sync${of && `, ${of}`}.${total}`, notice, follow: fresh ? ["What was posted on Sync this week?"] : [] };
  return { doing, text: `${some.length ? `**${big(many(found.length, what, more))}** on Sync${of && `, ${of}`}:${total}\n\n${some.map(u => `- ${posted(u)}`).join("\n")}` : "No new posts on Sync."}${few.length ? `\n\n**${big(many(asks.length, "request"))}** changed:\n\n${few.map(r => `- ${asked(r)}`).join("\n")}` : ""}\n\n${found.length > SHOWN ? `These are the latest ${SHOWN} of ${found.length} posts. ` : ""}All of it is on the [Sync page](sync.html).`,
    uses: { ...usesOf([...some, ...few]), ...Object.fromEntries(some.filter(u => u.task?.key).map(u => [u.task.key, 1])) }, notice, follow: [...kind ? [] : ["Who is blocked on Sync?", "Who needs help?"], ...kind === "blocked" ? ["What is blocked?"] : []] };
}
/* A text to send, from the data. For one task it can be posted as a comment; it is never posted without a yes. */
function draft(p, v, hit) {
  const t = hit.t, doing = "Writing a draft";
  if (t && t.level < 2) return { ...detail(t, v), doing, text: `I can’t write an update on ${first(t)}, because I may not read its details for you.`, follow: [] };
  if (t) {
    const done = t.steps.filter(s => s.done).map(s => s.t), left = t.steps.filter(s => !s.done).map(s => s.t);
    const lines = [`Update on ${t.key}: ${statusName(t.status).toLowerCase()}, ${t.done ? "finished" : t.late ? `${many(TODAY - t.due, "day")} late, was due ${full(t.due)}` : `due ${dated(t.due)}`}.`, ...done.length ? [`Done: ${done.join("; ")}.`] : [], ...left.length ? [`Still to do: ${left.join("; ")}.`] : [], ...t.waits.length ? [`Waiting for ${list(t.waits.map(w => w.key ? `${w.key} (${people[w.who][0]}, due ${full(w.due)})` : `a task in ${w.dept}`))}.`] : []].map(l => l.replace(/([.?!])\.(?=\s|$)/g, "$1"));
    return { doing, text: `Here is a draft for ${linked(t)}, from its status, checklist and links:\n\n${lines.map(l => `> ${say(l)}`).join("\n")}\n\nIt goes on the task as your comment if you say yes. You can edit it there afterwards.`, uses: { [t.key]: t.level, ...Object.fromEntries(t.waits.filter(w => w.key).map(w => [w.key, 1])) }, action: { key: t.key, say: lines }, about: t.key };
  }
  const s = scopeOf(p, v), all = s.named ? s : scopeOf("my", v), open = all.all.filter(t => !t.done).sort(byDue), names = l => list([...l.slice(0, 4).map(t => say(t.title)), ...l.length > 4 ? [`${l.length - 4} more`] : []]), done = all.all.filter(t => t.done), going = open.filter(t => t.status !== "todo"), late = open.filter(t => t.late), wait = open.filter(t => t.waits.length);
  if (!all.all.length) return { doing, text: `I have nothing to write about: I can’t see any work ${all.of}.`, notice: all.notice };
  const c = cards([...new Set([...going, ...late, ...wait])]); for (const t of [done, going, late, wait].flatMap(l => l.slice(0, 4))) c.uses[t.key] ??= 1;
  return { doing, text: `Here is a draft about the work ${all.of}. Copy it with the button below; I don’t send it anywhere.\n\n> Update, ${full(TODAY)}\n${[["Completed", done], ["Under way", going], ["Late", late], ["Waiting for other work", wait]].filter(([, l]) => l.length).map(([n, l]) => `> ${n}: ${names(l)}.`).join("\n")}`, ...c, notice: all.notice };
}

/* ---- doing something ---- */
const POLITE = "^(?:(?:please|can you|could you|would you|i want to|i'd like to|let's|let us|ok|okay|and|now|then)[ ,]+)*", ANSWERS = new RegExp(`${POLITE}(?:accept|decline|reject|approve|withdraw|answer|ask|request)\\b`), ASKING = /^(?:what|which|who|whose|where|when|why|how|is|are|was|were|did|does|do|has|have|any|show|list|tell|latest|recent)\b/;
const VERB = /^(?:(?:please|can you|could you|would you|i want to|i'd like to|let's|let us|ok|okay|and|now|then)[ ,]+)*(mark|set|move|change|complete|close|finish|reopen|start|hand|assign|reassign|give|postpone|push|delay|extend|reschedule|bring|make|put|raise|lower|delete|remove|archive|create|add|send|email|invite)\b/;
function wanted(verb, p, t) { // answers { due | status | who | prio }, or a text on why not
  const prio = p.match(/\b(urgent|high|medium|low|no)\b[\w ]*\bpriority\b|\bpriority\b[\w ]*\b(urgent|high|medium|low|none)\b/) || verb === "make" && p.match(/\b(urgent)\b/); if (prio) { const k = prio[1] || prio[2]; return { prio: k === "no" ? "none" : k }; }
  if (/^(hand|assign|reassign|give)$/.test(verb)) { const who = personIn(p); return who ? { who } : "Who should get it? Give me a name from the team."; }
  if (verb === "reopen") return { status: "progress" }; if (/^(complete|close|finish)$/.test(verb)) return { status: "done" };
  const n = dayIn(p, t.due); if (n || Number.isNaN(n)) return n >= FIRST && n <= LAST ? { due: n } : `I can only use dates from ${full(FIRST)} to ${full(LAST)}, 2026.`;
  const status = has(p, "done|completed?|finished") ? "done" : has(p, "in progress|under way|started") || verb === "start" ? "progress" : has(p, "(?:in |to |for )?review") ? "review" : has(p, "to ?do|not started") ? "todo" : ""; if (status) return { status };
  const who = /^(move|change|set|put)$/.test(verb) && personIn(p.replace(/\bme\b/g, " ")); return who ? { who } : null;
}
function act(verb, p, v, hit) {
  const doing = "Checking what you may change";
  if (/^(delete|remove|archive|create|add|send|email|invite)$/.test(verb)) return { doing, text: "I can’t do that. I can change a task’s status, due date, person or priority, and post an update on it as a comment. Each time I ask you first." };
  const t = hit.t, set = t && wanted(verb, hit.rest, t); if (!t || !set) return null;
  const base = { doing, about: t.key, uses: { [t.key]: t.level } }; if (typeof set === "string") return { ...base, text: set };
  if (!t.change) return { ...base, text: `I can’t change ${linked(t)} for you.`, notice: { title: "Your role can’t change this task", body: `${ROLES[v.role].can(list(v.mine)).at(-1)[1].replace(/^./, c => `As ${ROLES[v.role].a} you can change ${c.toLowerCase()}`)} ${big(whoIs(t.who))} ${t.who === ME ? "have" : "has"} this one.` }, follow: t.level > 1 && !t.done ? [`Draft an update on ${t.key}`] : [] };
  const [k, value] = Object.entries(set)[0]; if (t[k] === value) return { ...base, text: `${linked(t)} is already ${k === "due" ? `due ${dated(value)}` : k === "who" ? `with ${whoIs(value)}` : k === "prio" ? `at “${prioName(value)}”` : `“${statusName(value)}”`}. There is nothing to change.` };
  const wait = value === "done" && t.waits.length ? ` It still waits for ${waitsOf(t)}.` : "";
  return { ...base, text: `I can do that for ${linked(t)}.${wait} Nothing changes until you say yes.`, action: { key: t.key, set, was: t[k] } };
}
const rights = v => ({ doing: "Checking your role", text: `You are **${say(people[ME][0])}** from ${list(v.mine)}, viewing as **${ROLES[v.role].a}**. For this role:\n\n${ROLES[v.role].can(list(v.mine)).map(([k, s]) => `- ${k}: ${s}`).join("\n")}\n\nChange it with “View as” above. These roles are an illustration for the demo, not security: the pages themselves show everything.`, follow: HELP.slice(0, 2) });

export function answer(prompt, v, at = {}) {
  const p = flat(prompt).replace(/\s+/g, " ").trim(), isTask = k => k?.startsWith("REQ-") ? "" : k, hit = taskIn(p, v, { page: isTask(at.page), last: isTask(at.last) }), verb = p.match(VERB)?.[1];
  const key = requestIn(p, v, at, hit), rest = hit.t ? hit.rest : p, onRequests = has(rest, "requests?"), noChange = { doing: "Checking what I can do", text: `I can’t send, answer or change requests. You can do that on ${key && v.requests.some(r => r.key === key) ? `[the page of ${key}](requests.html#${key})` : "the [Requests page](requests.html)"}.`, about: key };
  if (key) return (verb || ANSWERS.test(p)) && !ASKING.test(p) ? noChange : requestDetail(key, v);
  if (hit.key && !hit.t) return v.closed.has(hit.key) ? { doing: "Checking your role", text: `I can’t show you ${hit.key} or change it.`, notice: closedNotice(v, v.closed.get(hit.key)) } : { doing: `Looking for ${hit.key}`, text: `There is no task ${hit.key}. It may have been deleted, or the number is wrong.` };
  if (has(p, "what can i (?:see|do|change)|what may i|my role|which role|permissions?|allowed|who am i|view as|why can't i")) return rights(v);
  if (!ASKING.test(p) && (ANSWERS.test(p) || verb && onRequests)) return noChange;
  const needsHelp = has(rest, "needs? (?:some |our |my |your )?(?:help|hand)|help needed|(?:ask|asks|asked|asking) for help|help from|(?:i|we) help");
  if (has(rest, "sync") && (ASKING.test(p) || !has(p, "draft|write|compose|prepare|post|send")) || needsHelp || has(rest, "posts|posted") || ASKING.test(p) && has(rest, "updates|post")) return sync(p, v, hit);
  if (onRequests || has(rest, "ask|asks|asked|asking") && !has(rest, "tasks?") && (has(rest, "us|we|our|i") || deptIn(rest, v))) return asksFor(rest, v, hit);
  const drafting = has(p, "draft|write|compose|prepare|post|send") && has(p, "updates?|status|note|comment|message|summary|report|mail|email|text");
  if (drafting || verb) { if (hit.several) return { doing: "Looking for the task", text: "I found more than one task like that. Which one? Its number is enough.", ...cards(hit.several) }; }
  if (drafting) return draft(hit.t ? hit.rest : p, v, hit);
  if (verb) { const done = act(verb, p, v, hit); if (done) return done; }
  if (has(p, "prices?|costs?|how much|margins?|discounts?|rebates?|budgets?|profits?|earns?|charge|fees?")) return money(hit.t ? hit.rest : p, v, hit);
  if (hit.t) return detail(hit.t, v);
  if (has(p, "blocked|blocking|blockers?|stuck|waits?|waiting|held up|holding up|depends?")) return blocked(p, v);
  if (has(p, "chang(?:e|es|ed)|new|news|happened|happening|did|activity|recent(?:ly)?|lately|since yesterday|missed")) return changed(p, v);
  if (has(p, "my week|my day|summar(?:y|ise|ize)|agenda|catch me up|what should i (?:do|work on)(?: next)?") && !scopeOf(p.replace(/\b(my|i|me)\b/g, ""), v).named) return week(p, v);
  if (has(p, "due|deadlines?|late|overdue|behind|this week|next week|next \\d+ days|today|tomorrow|this month|upcoming|coming up")) return due(p, v);
  if (scopeOf(p, v).named && (!has(p, "my|i|me") || has(p, "tasks?|work(?:ing)?|doing|projects?|team|department"))) return group(p, v);
  if (hit.several) return { doing: "Looking for the task", text: "I found more than one task like that. Which one do you mean?", ...cards(hit.several) };
  if (/^(hi|hello|hey|help|thanks|thank you)\b/.test(p) || has(p, "what can you do|how do you work|what do you do|help")) return { doing: "Thinking", text: "I can look up what is blocked, due, late or changed, what a department, project or person is doing, what a task is about, which requests are open, and what was posted on Sync. I can draft an update, and change a task’s status, date, person or priority once you say yes.\n\nI am a script that reads the demo’s data. There is no AI model behind me.", follow: starters(v, at.page, at.place) };
  return { doing: "Thinking", text: "I can’t answer that. I am a script, and I only know Tasklane’s tasks, people, activity, requests and Sync. If it is about a task or a request, its number helps, such as HAR-4 or REQ-1.", follow: starters(v, at.page, at.place) };
}
