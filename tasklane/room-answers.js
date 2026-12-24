/* What the assistant answers about the meeting it is in. A script, as answers.js is: what it leaves (null) that file answers, from what the role may see.
   What was said and noted in the room is open to whoever is in it, whatever their role; prices, margins and other departments' work still go by the role. */
import { ME, TODAY, team, people, fmt } from "./data.js";
import { flat, say, list } from "./answers.js";

const called = id => id === ME ? "you" : say(people[id][0]), ABOUT = ["What was decided?", "What are the action items?"];
const lines = (notes, more = () => "") => notes.map(n => `- ${say(n.text)}${more(n)}`).join("\n"), owner = n => ` (${called(n.who)}, ${n.due === TODAY ? "today" : fmt(n.due, { month: "long", day: "numeric" })})`;

/* now(): { here, title, project, said: [{ who, text }], notes }. here: whether the assistant is in the meeting. */
export function roomGuide(now) {
  return {
    starters() { const { project, here } = now(); return [...here ? ["What did I miss?", ...ABOUT] : [], ...project ? [`What is blocked in ${project}?`, `What is the discount for ${project}?`] : ["What is due this week?"]]; },
    answer(prompt) {
      const p = flat(prompt), { here, title, project, said, notes: all } = now(), notes = kind => all.filter(n => n.kind === kind && n.text), by = Object.keys(team).find(id => [people[id][0], team[id].name].some(n => new RegExp(`\\b(?:${flat(n)}|${flat(n).split(" ")[0]})\\b`).test(p)));
      const what = /\bsync\b|\binbox\b|\brequests?\b|\b[a-z]{3}-\d+\b/.test(p) ? "" : /\bdecid|\bdecisions?\b|\bagreed?\b/.test(p) ? "decision" : /\baction items?\b|\bactions\b|\bto-?dos?\b|\bfollow-?ups?\b/.test(p) ? "action" : /\b(?:say|said|says)\b/.test(p) && (by || /\b(?:last|just|i)\b/.test(p)) ? "said" : /\bmiss(?:ed)?\b|\bcatch me up\b|\bmeeting\b|\bso far\b|\bsummar/.test(p) ? "summary" : "";
      if (!what) return null; const doing = "Reading the transcript";
      if (!here) return { doing: "Looking at the meeting", text: `I am not in “${say(title)}”, so I can’t tell you what was said there. Add me to the meeting, then ask again.`, follow: project ? [`What is blocked in ${project}?`] : [] };
      if (!said.length) return { doing, text: "Nothing has been said in this meeting yet. Join it, and I follow along.", follow: project ? [`What is blocked in ${project}?`] : [] };
      if (what === "said") {
        const who = by || (/\bi\b/.test(p) ? ME : ""), found = said.filter(l => !who || l.who === who).slice(-3); if (!found.length) return { doing, text: `${who === ME ? "You have" : `${called(who)} has`} not said anything yet.`, follow: ABOUT };
        return { doing, text: `${who ? `The last ${found.length === 1 ? "thing" : "things"} ${called(who)} said` : "The last lines"}:\n\n${found.map(l => `- ${who ? "" : `${called(l.who)}: `}“${say(l.text)}”`).join("\n")}`, follow: ABOUT };
      }
      const found = notes(what);
      if (what === "decision") return { doing, text: found.length ? `Decided so far:\n\n${lines(found)}` : "Nothing was decided so far.", follow: ["What are the action items?"] };
      if (what === "action") { const mine = found.filter(n => n.who === ME); return { doing, text: found.length ? `Action items so far:\n\n${lines(found, owner)}\n\n${mine.length ? `${mine.length === 1 ? "One is" : `${mine.length} are`} yours. ` : ""}I don’t make tasks of them by myself. Choose Create task in the notes, and confirm it there.` : "There are no action items so far.", follow: ["What was decided?"] }; }
      const open = [notes("decision").length && "decisions", notes("action").length && "action items"].filter(Boolean);
      return { doing, text: found.length ? `So far in “${say(title)}”:\n\n${lines(found)}${open.length ? `\n\nThere are also ${list(open)} in the notes.` : ""}` : `So far there is only a greeting. The last line was “${say(said.at(-1).text)}”`, follow: ABOUT };
    }
  };
}
