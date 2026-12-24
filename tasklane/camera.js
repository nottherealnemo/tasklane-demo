/* Your own camera, for the meeting room (meeting.html). It is asked for only by on(), and only the picture, never the sound. The picture goes to the <video> here
   and nowhere else: it is not recorded, sent or stored, and neither is which camera you chose. off() gives the camera back, so its light goes out.
   Leaving the page does the same. */
const WHY = {
  blocked: "Your camera is off, because this browser or device does not allow this page to use it. To use it, allow the camera in the browser’s site settings, then turn it on again. You can take part without it.",
  none: "No camera was found. Connect one and turn it on again, or take part without it.",
  busy: "Your camera did not start. Another app may be using it: close that app, then turn the camera on again.",
  lost: "Your camera was disconnected or its permission was taken back, so it is off now.",
  unable: "This browser can’t use a camera on this page. You can take part without it."
};
const reason = e => ["NotAllowedError", "SecurityError"].includes(e?.name) ? "blocked" : ["NotFoundError", "OverconstrainedError"].includes(e?.name) ? "none" : "busy";

/* changed(): called whenever something of this is another now. state: "off", "asking" or "on". problem: why it is off, in words, or "".
   list: the cameras, { id, name }, known once one was allowed. chosen: the id of the one in use, or to use next. */
export function createCamera(changed) {
  const video = Object.assign(document.createElement("video"), { muted: true, playsInline: true, autoplay: true, disablePictureInPicture: true }); video.setAttribute("aria-hidden", "true");
  const cam = { video, state: "off", problem: "", list: [], chosen: "", on, off, choose }; let stream = null, turn = 0; // turn: an answer that comes after the camera was turned off again is an old one
  const free = s => { for (const t of s?.getTracks() ?? []) t.stop(); };
  function set(state, problem = "") { cam.state = state; cam.problem = problem; changed(); }
  function off(problem = "") { turn++; free(stream); stream = video.srcObject = null; if (cam.state !== "off" || cam.problem !== problem) set("off", problem); }
  async function on() {
    const mine = ++turn; free(stream); stream = video.srcObject = null; if (!navigator.mediaDevices?.getUserMedia) { set("off", WHY.unable); return; } // a page that is not on https has none
    if (cam.state !== "on") set("asking"); let got; // from one camera to another it stays on
    try { got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1280 }, height: { ideal: 720 }, ...cam.chosen ? { deviceId: { exact: cam.chosen } } : { facingMode: "user" } } }); }
    catch (e) { if (mine !== turn) return; const why = reason(e); if (why === "none") cam.chosen = ""; set("off", WHY[why]); look(); return; }
    if (mine !== turn) { free(got); return; }
    stream = got; const [track] = got.getVideoTracks(), { deviceId, facingMode } = track.getSettings(); cam.chosen = deviceId || cam.chosen;
    track.addEventListener("ended", () => { if (stream === got) off(WHY.lost); });
    video.toggleAttribute("data-mirror", facingMode !== "environment"); video.srcObject = got; set("on"); look(); // you see yourself as in a mirror, but not what is behind the device
  }
  function choose(id) { if (id === cam.chosen) return; cam.chosen = id; if (cam.state === "off") changed(); else on(); }
  async function look() {
    let all = []; try { all = await navigator.mediaDevices.enumerateDevices(); } catch {}
    const list = all.filter(d => d.kind === "videoinput" && d.deviceId && d.label).map(d => ({ id: d.deviceId, name: d.label.replace(/\s*\([\da-f]{4}:[\da-f]{4}\)$/i, "") })); // without the numbers of its maker
    if (JSON.stringify(list) === JSON.stringify(cam.list)) return; cam.list = list; if (cam.state === "off" && !list.some(d => d.id === cam.chosen)) cam.chosen = ""; changed();
  }
  navigator.mediaDevices?.addEventListener?.("devicechange", () => { if (cam.list.length) look(); });
  addEventListener("pagehide", () => off());
  return cam;
}
