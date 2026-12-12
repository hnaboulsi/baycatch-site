const OUTCOME_AT = [1.73, 4.47, 6.87, 9.43, 11.93, 14.5, 17.9, 21.3, 23.73, 26.33, 28.5, 31.47, 34.2, 36.37];
const HOLD = 0.8;
const LOGS = [
  ["11/29", "trials-live-final.csv", 70, "23:14 – 23:42", "9304200", "Nov 30, 01:33", "Setup problems. The tracker waited for 10 points, and nothing was caught."],
  ["12/3", "trials-live-1203.csv", 65, "20:37 – 20:58", "7d0db96", "Dec 3, 22:31", "Logging bug. Our first catches, but results sometimes landed on the wrong row."],
  ["12/4", "trials-live-baymax-1204.csv", 85, "23:23 – 23:41", "99985c6", "Dec 5, 16:44", "Real throws with the first ready pose. Some landing spots were out of the arm’s reach."],
  ["12/5, early", "trials-live-newpose-1205.csv", 200, "00:15 – 01:45", "0aa4371", "Dec 5, 16:08", "Good tracking. Second ready pose and the uncut run."],
  ["12/5, evening", "trials-live-baymax-1205-early.csv", 31, "21:39 – 21:49", "f2c276c", "Dec 6, 19:53", "Calibration issue. The marker position was 7.9 cm off, and nothing was caught."],
  ["12/5, late", "trials-live-baymax-1205.csv", 59, "22:32 – 23:41", "f2c276c", "Dec 6, 19:53", "Good tracking after we re-measured the marker. Near the end, all 17 moves reached the scoop."],
  ["12/6", "trials-live-baymax-1206.csv", 9, "23:04 – 23:36", "c7eda4e", "Dec 6, 23:55", "Calibration issue. The RealSense came loose, so we recalibrated from the scoop."],
  ["12/7", "trials-live-baymax-1207.csv", 190, "00:54 – 02:46", "0bd89d7", "Dec 7, 02:50, also 01:50 and 02:13", "Good tracking. Our last night, with the aim correction."],
];

const film = document.querySelector('#lab');
const speed = document.querySelector('#speed');
speed.hidden = false;
speed.onclick = () => {
  const slow = film.playbackRate === 1;
  film.playbackRate = slow ? 0.25 : 1;
  speed.setAttribute('aria-pressed', slow);
  speed.textContent = slow ? 'Play at normal speed' : 'Play at ¼ speed';
  if (film.paused) film.play();
};
film.onended = () => {
  film.playbackRate = 1;
  speed.setAttribute('aria-pressed', false);
  speed.textContent = 'Play at ¼ speed';
};

document.querySelector('#logs tbody').innerHTML = LOGS.map(([date,file,count,time,hash,when,note]) =>
  `<tr><td>${date}<small>${note}</small></td><td>${count}</td><td>${time}</td><td title="${when}">${hash}</td><td><a href="log.html?f=${file}"><span>${file}</span><b>View</b></a> <a download href="data/logs/${file}" aria-label="Download ${file}">↓</a></td></tr>`
).join('');

const video = document.querySelector('#runVideo');
const body = document.querySelector('#runLog tbody');
const marks = { y:'Stayed in', n:'Miss', b:'Bounced out', m:'Excluded' };
const scrollBox = body.closest('.scroller');
let active = -1;

function syncRun() {
  let index = OUTCOME_AT.findIndex(at => video.currentTime < at + HOLD);
  if (index < 0) index = OUTCOME_AT.length - 1;
  if (active === index) return;
  active = index;
  Array.from(body.rows).forEach((row,i) => row.classList.toggle('now', i === index));
  const row = body.rows[index];
  scrollBox.scrollTop = row.offsetTop - (scrollBox.clientHeight - row.clientHeight) / 2;
}

async function loadRun() {
  const response = await fetch('data/logs/' + LOGS[3][1]);
  if (!response.ok) throw Error(response.status);
  // This logger writes plain numeric fields, ISO timestamps and single-word marks.
  const rows = (await response.text()).trim().split(/\r?\n/).slice(1)
    .map(line => line.split(',')).filter(([id]) => id >= 142 && id <= 155);
  if (rows.length !== OUTCOME_AT.length) throw Error('Run length mismatch');
  rows.forEach(([id,time,,,,x,y,,,,,move,,,mark],i) => {
    const row = body.insertRow();
    const jump = document.createElement('button');
    jump.textContent = '#' + id;
    row.insertCell().append(jump);
    for (const field of [time.slice(11), Math.round(x*100)+', '+Math.round(y*100), Number(move).toFixed(2)+' s', marks[mark]]) {
      row.insertCell().textContent = field;
    }
    row.onclick = () => {
      video.currentTime = i ? OUTCOME_AT[i-1] + HOLD + 0.05 : 0;
      video.play();
    };
  });
  for (const event of ['timeupdate','seeked','play']) video.addEventListener(event,syncRun);
  syncRun();
}
loadRun().catch(() => {
  body.insertRow().insertCell().textContent = 'Log unavailable. Download the CSV above.';
});
document.addEventListener('play', e => {
  for (const v of document.querySelectorAll('video')) if (v !== e.target) v.pause();
},true);
document.querySelectorAll('details').forEach(panel => panel.ontoggle = () => {
  panel.querySelectorAll('video').forEach(v => {
    if (panel.open) v.preload = 'auto';
    else v.pause();
  });
});
