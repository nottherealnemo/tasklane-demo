/* The icons on the donut of the statuses, on the Overview and on Status: each in the middle of its part, if the part has room for it.
   from, part: where it starts and how long it is, of 100. */
export function mark(g, from, part) {
  const a = (from + part / 2) / 50 * Math.PI; g.style.opacity = part < 7 ? 0 : 1;
  g.style.transform = `translate(${60 + 44 * Math.sin(a) - 5}px, ${60 - 44 * Math.cos(a) - 5}px) scale(.625)`; // 10 across
}
