const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const nav = document.getElementById("nav");
const onScroll = () => nav.classList.toggle("scrolled", scrollY > 8);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

const montage = document.getElementById("montage");
const montageVideo = montage.querySelector("video");
montage.querySelector(".play").addEventListener("click", () => {
  montageVideo.controls = true;
  montageVideo.play();
});
montageVideo.addEventListener("play", () => montage.classList.add("playing"));

const inView = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const v = e.target;
    if (e.isIntersecting) {
      if (v.preload === "none") v.preload = "auto";
      if (!reduceMotion) v.play().catch(() => {});
    } else {
      v.pause();
    }
  }
}, { threshold: 0.35 });
document.querySelectorAll("video[data-autoplay]").forEach((v) => inView.observe(v));

const RUN = [
  [142, "01:11:24", 47, 26, 0.36, 0.49, "y"],
  [143, "01:11:33", 53, 36, 0.37, 0.30, "y"],
  [144, "01:11:41", 48, 67, 0.43, 0.46, "y"],
  [145, "01:11:49", 52, 53, 0.35, 0.26, "y"],
  [146, "01:11:57", 54, 43, 0.37, 0.23, "y"],
  [147, "01:12:06", 57, 64, 0.39, 0.30, "y"],
  [148, "01:12:15", 46, 89, 0.13, 0.60, "m"],
  [149, "01:12:18", 53, 47, 0.36, 0.20, "y"],
  [150, "01:12:26", 65, 20, 0.41, 0.43, "y"],
  [151, "01:12:35", 66, 68, 0.28, 0.42, "n"],
  [152, "01:12:39", 58, 24, 0.41, 0.30, "y"],
  [153, "01:12:51", 71, 38, 0.36, 0.16, "y"],
  [154, "01:13:01", 68, 63, 0.27, 0.37, "b"],
  [155, "01:13:06", 53, 31, 0.30, 0.34, "y"],
];
const OUTCOME_AT = [1.73, 4.47, 6.87, 9.43, 11.93, 14.5, 17.9, 21.3, 23.73, 26.33, 28.5, 31.47, 34.2, 36.37];
const HOLD = 0.8;

const runVideo = document.getElementById("runVideo");
const runBody = document.querySelector("#runLog tbody");
runBody.innerHTML = RUN.map(([id, t, x, y, left, move, mark]) =>
  `<tr data-i="${RUN.findIndex((r) => r[0] === id)}"><td>${id}</td><td>${t}</td><td>${x}, ${y} cm</td><td>${left.toFixed(2)} s</td><td>${move.toFixed(2)} s</td><td><span class="mark"><i class="dot ${mark}"></i>${mark}</span></td></tr>`
).join("");
const runRows = [...runBody.rows];

function syncRun() {
  const t = runVideo.currentTime;
  const playing = !runVideo.paused || t > 0;
  let now = OUTCOME_AT.findIndex((at) => t < at + HOLD);
  if (now === -1) now = RUN.length;
  runRows.forEach((row, i) => {
    row.classList.toggle("now", playing && i === now);
    row.classList.toggle("future", playing && i > now);
  });
}
runVideo.addEventListener("timeupdate", syncRun);
runVideo.addEventListener("seeked", syncRun);
runRows.forEach((row, i) => row.addEventListener("click", () => {
  runVideo.currentTime = i === 0 ? 0 : OUTCOME_AT[i - 1] + HOLD + 0.05;
  runVideo.play();
}));
new IntersectionObserver(([e]) => {
  if (e.isIntersecting && !reduceMotion && runVideo.currentTime === 0) runVideo.play().catch(() => {});
  if (!e.isIntersecting) runVideo.pause();
}, { threshold: 0.5 }).observe(runVideo);

const HEAT = {
  dec5: { src: "media/heatmap-dec5.mp4", note: "12/5: all 106 marked throws from the night of the new ready pose, 49% caught. No joint log that night, so the arm's motion is rebuilt from its planned moves." },
  dec7: { src: "media/heatmap-dec7.mp4", note: "12/7: the 65 throws made at 85–90% arm speed, 62% caught. Tosses 167 and 149 use the logged joint angles." },
};
const heatVideo = document.getElementById("heatVideo");
const heatNote = document.getElementById("heatNote");
document.querySelectorAll(".seg-control button").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll(".seg-control button").forEach((o) => o.setAttribute("aria-selected", o === b));
  const set = HEAT[b.dataset.set];
  heatVideo.src = set.src;
  heatNote.textContent = set.note;
  if (!reduceMotion) heatVideo.play().catch(() => {});
}));
heatNote.textContent = HEAT.dec7.note;

const SESSIONS = [
  ["11/29", "Pink ball, first live session", 0, 0, 0, "No throws were marked; none were caught"],
  ["12/3", "Marking script tagged the wrong rows", 2, 0, 0, "Marks unreliable; 3 catches on video"],
  ["12/4, 23:23", "", 8, 0, 15],
  ["12/5, 00:15", "New ready pose", 52, 17, 37],
  ["12/5, 21:39", "Tag pose 7.9 cm off", 0, 0, 12],
  ["12/5, 22:32", "Tag re-measured", 11, 10, 19],
  ["12/6, 23:04", "Tag checked against the scoop", 1, 1, 4],
  ["12/7, 00:54", "Final night", 56, 18, 33],
];
const BLOCKS = [
  ["00:54 – 01:50", "Minimum move time, auto-dump", 8, 7, 13],
  ["01:52 – 02:07", "Aim corrected, higher lobs", 23, 3, 7],
  ["02:09 – 02:10", "Skipping early points, reverted", 1, 0, 1],
  ["02:17 – 02:46", "Cameras re-located", 24, 8, 12],
];

function bars(el, rows) {
  const max = Math.max(...rows.map((r) => r[2] + r[3] + r[4]));
  el.innerHTML = rows.map(([label, sub, y, b, n, empty]) => {
    const total = y + b + n;
    const pct = total ? Math.round((100 * y) / total) : 0;
    const w = (v) => `${(100 * v) / max}%`;
    const track = total && !empty
      ? `<div class="bar-track" role="img" aria-label="${y} caught, ${b} bounced out, ${n} missed">${y ? `<i class="y" style="width:${w(y)}"></i>` : ""}${b ? `<i class="b" style="width:${w(b)}"></i>` : ""}${n ? `<i class="n" style="width:${w(n)}"></i>` : ""}</div>`
      : `<div class="bar-empty">${empty}</div>`;
    const val = total && !empty ? `<b>${y}</b> / ${total} · ${pct}%` : "–";
    return `<div class="bar-row"><div class="bar-label"><b>${label}</b>${sub ? `<span>${sub}</span>` : ""}</div>${track}<div class="bar-val">${val}</div></div>`;
  }).join("");
}
bars(document.getElementById("sessions"), SESSIONS);
bars(document.getElementById("blocks"), BLOCKS);

const LOGS = [
  ["11/29", "trials-live-final.csv", 70, "23:14 – 23:42", "9304200", "Nov 30, 01:33"],
  ["12/3", "trials-live-1203.csv", 65, "20:37 – 20:58", "7d0db96", "Dec 3, 22:31"],
  ["12/4", "trials-live-baymax-1204.csv", 85, "23:23 – 23:41", "99985c6", "Dec 5, 16:44"],
  ["12/5, early", "trials-live-newpose-1205.csv", 200, "00:15 – 01:45", "0aa4371", "Dec 5, 16:08"],
  ["12/5, evening", "trials-live-baymax-1205-early.csv", 31, "21:39 – 21:49", "f2c276c", "Dec 6, 19:53"],
  ["12/5, late", "trials-live-baymax-1205.csv", 59, "22:32 – 23:41", "f2c276c", "Dec 6, 19:53"],
  ["12/6", "trials-live-baymax-1206.csv", 9, "23:04 – 23:36", "c7eda4e", "Dec 6, 23:55"],
  ["12/7", "trials-live-baymax-1207.csv", 190, "00:54 – 02:46", "0bd89d7", "Dec 7, 02:50, also 01:50 and 02:13"],
];
const DL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12m0 0l-5-5m5 5l5-5M5 20h14"/></svg>';
document.querySelector("#logs tbody").innerHTML = LOGS.map(([s, f, n, span, hash, when]) =>
  `<tr><td>${s}</td><td class="mono">${n}</td><td class="mono">${span}</td><td class="mono">${hash} · ${when}</td><td><a href="data/logs/${f}" download>${DL}${f}</a></td></tr>`
).join("");
