// Draws the profile SVGs from your public GitHub activity (Node 18+, no packages)
const fs = require('fs');
const user = process.env.GH_USER || 'kalumu';
const token = process.env.GITHUB_TOKEN;
const TAGLINE = 'TypeScript developer. Working on imConnect right now.';
const TZ_HOURS = 3; // used by the wall clock (East Africa Time)

const headers = { 'User-Agent': 'pixel-room' };
if (token) headers.Authorization = `Bearer ${token}`;
const api = async path => {
  const res = await fetch('https://api.github.com' + path, { headers });
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${path}`);
  return res.json();
};

const C = { card: '#151b23', edge: '#222a35', text: '#f0f3f6', soft: '#c9d1d9', dim: '#8b949e', green: '#3fc950', cell: '#1c232d' };
const LANG = { TypeScript: '#3178c6', JavaScript: '#f1e05a', Python: '#3572a5', HTML: '#e34c26', CSS: '#663399', Java: '#b07219', Go: '#00add8', Rust: '#dea584', PHP: '#4f5d95', Dart: '#00b4ab' };
const esc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const text = (x, y, s, size, fill, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const MONO = 'font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"';
const BOLD = 'font-weight="bold"';

// looping animation around a piece of the drawing
const move = (body, values, dur) => `<g>${body}<animateTransform attributeName="transform" type="translate" values="${values}" dur="${dur}" repeatCount="indefinite"/></g>`;
const fade = (body, values, dur, begin = '0s') => `<g>${body}<animate attributeName="opacity" values="${values}" dur="${dur}" begin="${begin}" repeatCount="indefinite"/></g>`;

// 5x7 bitmap font, one number per row
const FONT = {
  A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], C: [14,17,16,16,16,17,14], D: [30,17,17,17,17,17,30],
  E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16], G: [14,17,16,23,17,17,15], H: [17,17,17,31,17,17,17],
  I: [14,4,4,4,4,4,14], J: [7,2,2,2,2,18,12], K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31],
  M: [17,27,21,21,17,17,17], N: [17,25,21,19,17,17,17], O: [14,17,17,17,17,17,14], P: [30,17,17,30,16,16,16],
  Q: [14,17,17,17,21,18,13], R: [30,17,17,30,20,18,17], S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4],
  U: [17,17,17,17,17,17,14], V: [17,17,17,17,17,10,4], W: [17,17,17,21,21,21,10], X: [17,17,10,4,10,17,17],
  Y: [17,17,10,4,4,4,4], Z: [31,1,2,4,8,16,31],
  0: [14,17,19,21,25,17,14], 1: [4,12,4,4,4,4,14], 2: [14,17,1,2,4,8,31], 3: [30,1,1,14,1,1,30],
  4: [2,6,10,18,31,2,2], 5: [31,16,30,1,1,17,14], 6: [6,8,16,30,17,17,14], 7: [31,1,2,4,8,8,8],
  8: [14,17,17,14,17,17,14], 9: [14,17,17,15,1,2,12],
  '>': [8,4,2,1,2,4,8], '-': [0,0,0,31,0,0,0], '_': [0,0,0,0,0,0,31], '*': [0,4,21,14,21,4,0], ' ': [0,0,0,0,0,0,0],
};
const pixelWidth = (s, size) => s.length * 6 * size - size;
function pixel(x, y, s, size, fill) {
  let d = '';
  [...s.toUpperCase()].forEach((ch, i) => (FONT[ch] || FONT['-']).forEach((bits, row) => {
    for (let col = 0; col < 5; col++) if (bits & (16 >> col)) d += `M${x + (i * 6 + col) * size} ${y + row * size}h${size}v${size}h-${size}z`;
  }));
  return `<path d="${d}" fill="${fill}"/>`;
}

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif" shape-rendering="crispEdges">\n${body}\n</svg>\n`;
const card = (x, y, w, h) => rect(x, y, w, h, C.card, `rx="12" stroke="${C.edge}" shape-rendering="auto"`);
const heading = (x, y, s, size = 2) => pixel(x, y, `> ${s}`, size, C.green);

function room(d) {
  let o = `<clipPath id="r"><rect width="740" height="376" rx="12"/></clipPath><g clip-path="url(#r)">`;
  o += rect(0, 0, 740, 376, '#1c2133');
  for (let x = 26; x < 740; x += 52) o += rect(x, 0, 26, 296, '#20263a');
  // window
  o += rect(26, 40, 176, 142, '#10131c') + rect(34, 48, 160, 126, '#79c0ff');
  o += rect(138, 66, 28, 28, '#ffd54a') + `<clipPath id="w"><rect x="34" y="48" width="160" height="126"/></clipPath><g clip-path="url(#w)">${move(rect(0, 62, 20, 10, '#fff') + rect(10, 68, 24, 10, '#fff'), '0 0;196 0', '18s')}</g>`;
  o += rect(110, 48, 8, 126, '#10131c') + rect(34, 108, 160, 8, '#10131c') + rect(20, 180, 188, 10, '#6b4a32');
  // name plate
  const size = Math.min(4, Math.floor(130 / (user.length * 6))) || 2;
  const name = clip(user, 16).toUpperCase();
  const pw = Math.max(144, pixelWidth(name, size) + 24);
  o += rect(370 - pw / 2, 32, pw, 46, '#10131c') + rect(374 - pw / 2, 36, pw - 8, 38, '#f3e9d2');
  o += pixel(Math.round(370 - pixelWidth(name, size) / 2), 55 - Math.round(3.5 * size), name, size, '#2b1d16');
  // clock
  const now = new Date(Date.now() + TZ_HOURS * 3600e3);
  const hand = (turn, len, w) => `<line x1="648" y1="54" x2="${(648 + Math.sin(turn * 2 * Math.PI) * len).toFixed(1)}" y2="${(54 - Math.cos(turn * 2 * Math.PI) * len).toFixed(1)}" stroke="#10131c" stroke-width="${w}"/>`;
  o += `<circle cx="648" cy="54" r="24" fill="#f3e9d2" stroke="#10131c" stroke-width="4" shape-rendering="auto"/>`;
  o += hand((now.getUTCHours() % 12 + now.getUTCMinutes() / 60) / 12, 12, 3) + hand(now.getUTCMinutes() / 60, 18, 2);
  // monitor
  o += rect(276, 94, 202, 122, '#3a4356') + rect(282, 100, 190, 108, '#0d1b36') + rect(367, 216, 20, 8, '#3a4356');
  const lines = [d.commits[0], '$ git log --oneline', ...d.commits.slice(0, 5)];
  o += lines.map((l, i) => text(290, 115 + i * 14, clip(l, 32), 9, l.startsWith('$') ? '#c9d1d9' : '#7ee787',
    `${MONO} opacity="0"`).replace('</text>', `<animate attributeName="opacity" to="1" begin="${(i * 0.6).toFixed(1)}s" dur="0.2s" fill="freeze"/></text>`)).join('');
  o += fade(rect(290, 112 + lines.length * 14, 6, 3, '#7ee787'), '1;1;0;0', '1s');
  // bookshelves: one book per language
  o += d.languages.slice(0, 8).map((lang, i) => {
    const h = 38 - (i % 3) * 4, x = 574 + i * 18, fill = LANG[lang] || '#8b949e';
    return rect(x, 146 - h, 16, h, fill) + rect(x, 152 - h, 16, 3, '#00000055') + `<title>${esc(lang)}</title>`;
  }).join('');
  o += rect(570, 146, 150, 10, '#6b4a32') + rect(570, 208, 150, 10, '#6b4a32');
  // floor
  o += rect(0, 296, 740, 80, '#3d2b22') + rect(0, 296, 740, 6, '#5a3d2b');
  for (let y = 318; y < 376; y += 20) o += rect(0, y, 740, 2, '#2e201a');
  // lamp
  o += fade(`<polygon points="236,130 272,130 306,220 208,220" fill="#ffffff" opacity="0.08"/>`, '1;0.6;1', '3s');
  o += rect(234, 114, 40, 16, '#f2cc60') + rect(250, 130, 6, 90, '#4a5060');
  // desk, keyboard, mug
  o += rect(342, 210, 70, 10, '#4a5568') + rect(220, 220, 310, 14, '#6b4a32') + rect(220, 234, 310, 6, '#543a28');
  o += rect(236, 240, 10, 56, '#543a28') + rect(504, 240, 10, 56, '#543a28');
  o += rect(462, 194, 20, 26, '#d9d3c3') + rect(482, 200, 7, 12, '#d9d3c3');
  o += [[468, '0s'], [475, '1s']].map(([x, begin]) => fade(move(rect(x, 180, 3, 9, '#c9d1d9'), '0 0;0 -18', '2s'), '0.7;0', '2s', begin)).join('');
  // chair
  o += rect(418, 202, 10, 46, '#2c333f') + rect(372, 248, 56, 9, '#2c333f') + rect(394, 257, 9, 46, '#2c333f') + rect(376, 303, 46, 6, '#2c333f');
  // plant
  o += rect(131, 208, 6, 54, '#2ea043') + rect(112, 224, 20, 8, '#2ea043') + rect(137, 214, 22, 8, '#2ea043') + rect(108, 240, 24, 8, '#2ea043') + rect(137, 236, 20, 8, '#2ea043');
  o += rect(112, 260, 46, 7, '#7d4a32') + rect(116, 267, 38, 33, '#9a5b3c');
  // sleeping cat
  o += rect(586, 278, 52, 22, '#e8a65c') + rect(628, 266, 24, 26, '#e8a65c') + rect(628, 260, 7, 7, '#c27f3a') + rect(645, 260, 7, 7, '#c27f3a');
  o += rect(634, 278, 5, 2, '#2b1d16') + rect(644, 278, 5, 2, '#2b1d16') + rect(596, 284, 30, 4, '#c27f3a');
  o += move(rect(566, 292, 26, 7, '#c27f3a'), '0 0;0 -5;0 0', '2.4s');
  o += text(660, 252, 'z', 20, '#8b949e', MONO).replace('</text>', '<animate attributeName="opacity" values="0;1;0" dur="3s" repeatCount="indefinite"/></text>');
  return svg(740, 376, o + '</g>');
}

function about(d) {
  let o = card(1, 1, 736, 192) + heading(30, 35, 'ABOUT');
  o += text(30, 86, d.name, 25, C.text, BOLD) + text(30, 117, TAGLINE, 14, C.soft);
  o += text(30, 160, `${d.followers} followers · ${d.repoCount} repositories · ★ ${d.stars} stars`, 11, C.dim, MONO);
  o += rect(607, 49, 105, 105, C.text) + rect(610, 52, 99, 99, C.card);
  o += d.avatar
    ? `<image x="613" y="55" width="93" height="93" href="${d.avatar}" style="image-rendering:pixelated"/>`
    : identicon(613, 55, 93, d.name, '#3fc950');
  return svg(738, 194, o);
}

function stats(d) {
  let o = card(1, 1, 736, 70);
  [[d.commitCount, 'COMMITS'], [d.prCount, 'PULL REQS'], [d.stars, 'STARS'], [`${d.best}D`, 'BEST STREAK']].forEach(([value, label], i) => {
    const x = 24 + i * 180;
    o += pixel(x, 15, String(value), 3, C.text) + pixel(x, 46, label, 2, C.dim);
  });
  return svg(738, 72, o);
}

function identicon(x, y, size, seed, color) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const cell = size / 7;
  let o = rect(x, y, size, size, color, 'opacity="0.3" rx="6"');
  for (let row = 0; row < 5; row++) for (let col = 0; col < 3; col++) {
    if (!((h >>> (row * 3 + col)) & 1)) continue;
    for (const c of new Set([col, 4 - col])) o += rect(x + (c + 1) * cell, y + (row + 1) * cell, cell, cell, color);
  }
  return o;
}

function projects(d) {
  const list = d.projects.slice(0, 4);
  const h = 44 + Math.max(1, Math.ceil(list.length / 2)) * 152;
  let o = heading(2, 8, 'PROJECTS', 3) + `<line x1="180" y1="19" x2="736" y2="19" stroke="${C.edge}" stroke-width="2" stroke-dasharray="6 5"/>`;
  list.forEach((p, i) => {
    const x = 1 + (i % 2) * 375, y = 44 + Math.floor(i / 2) * 152;
    const color = LANG[p.language] || '#8b949e';
    o += card(x, y, 360, 140) + identicon(x + 12, y + 28, 84, p.name, color);
    o += text(x + 111, y + 37, clip(p.name, 26), 13, C.text, `${MONO} ${BOLD}`);
    o += text(x + 111, y + 59, clip(p.description || 'A project in progress.', 38), 11, C.dim);
    o += pixel(x + 111, y + 116, `* ${p.stars}`, 2, C.green);
    if (p.language) {
      const w = p.language.length * 6.7;
      o += rect(x + 334 - w, y + 115, 11, 11, color) + text(x + 350, y + 125, p.language, 11, C.dim, `${MONO} text-anchor="end"`);
    }
  });
  return svg(738, h, o);
}

function activity(d) {
  let o = card(1, 1, 736, 220) + heading(30, 34, 'ACTIVITY');
  const days = d.days.slice(-(25 * 7 + d.weekday + 1)); // 26 columns, Sunday first
  const max = Math.max(1, ...days.map(x => x.count));
  const shades = ['#0e4429', '#006d32', '#26a641', '#39d353'];
  const at = i => [+(30 + Math.floor(i / 7) * 13.4).toFixed(1), +(72 + (i % 7) * 13.4).toFixed(1)];

  // the snake wanders at random, avoiding its body and now and then heading for food
  const near = i => {
    const col = Math.floor(i / 7), row = i % 7;
    return [col > 0 && i - 7, col < 25 && i + 7, row > 0 && i - 1, row < 6 && i + 1].filter(n => n !== false);
  };
  const food = new Set();
  days.forEach((x, i) => { if (x.count) food.add(i); });
  // first move of the shortest route to any food that does not cross the body
  const toFood = (from, body) => {
    const seen = new Set([from, ...body]);
    const queue = near(from).filter(n => !seen.has(n)).map(n => [n, n]);
    queue.forEach(([n]) => seen.add(n));
    for (const [cell, first] of queue) {
      if (food.has(cell)) return first;
      for (const n of near(cell)) if (!seen.has(n)) { seen.add(n); queue.push([n, first]); }
    }
  };
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const path = [Math.floor(Math.random() * 7)];
  const lengths = [];
  let length = 4;
  while (path.length <= 1200) {
    const head = path.at(-1);
    if (food.delete(head)) length = Math.min(length + 1, 20);
    lengths.push(length);
    if (path.length >= 200 && !food.size) break;
    const body = path.slice(-length, -1);
    const free = near(head).filter(n => !body.includes(n));
    const ahead = path.length > 1 ? head + (head - path.at(-2)) : -1;
    let next = food.size && Math.random() < 0.3 ? toFood(head, body) : undefined;
    if (next === undefined) next = free.includes(ahead) && Math.random() < 0.6 ? ahead : pick(free.length ? free : near(head));
    path.push(next);
  }
  const steps = path.length + length; // extra steps let the tail leave the grid
  const dur = `${(steps * 0.1).toFixed(1)}s`;
  const frames = (attr, values) => `<animate attributeName="${attr}" values="${values.join(';')}" calcMode="discrete" dur="${dur}" repeatCount="indefinite"/>`;

  for (let i = 0; i < 26 * 7; i++) {
    const [x, y] = at(i);
    o += rect(x, y, 11, 11, C.cell);
    const n = days[i]?.count || 0;
    if (!n) continue;
    const eaten = Math.max(0.5, path.indexOf(i)) / steps;
    o += `<g>${fade(rect(x, y, 11, 11, shades[Math.ceil(n / max * 4) - 1]), '1;0.45;1', '2s')}<animate attributeName="opacity" values="1;0" keyTimes="0;${eaten.toFixed(4)}" calcMode="discrete" dur="${dur}" repeatCount="indefinite"/></g>`;
  }

  // tail first, so the head is drawn on top
  for (let k = length - 1; k >= 0; k--) {
    const xs = [], ys = [], seen = [];
    for (let s = 0; s < steps; s++) {
      const j = s - k;
      const [x, y] = at(path[Math.max(0, Math.min(j, path.length - 1))]);
      xs.push(x); ys.push(y);
      seen.push(j >= 0 && j < path.length && k < lengths[Math.min(s, path.length - 1)] ? 1 : 0);
    }
    o += `<rect width="11" height="11" rx="3" fill="${k ? '#a371f7' : '#e2ccff'}" opacity="0">${frames('x', xs)}${frames('y', ys)}${frames('opacity', seen)}</rect>`;
  }
  const plural = n => `${n} day${n === 1 ? '' : 's'}`;
  [['CURRENT STREAK', plural(d.current)], ['BEST STREAK', plural(d.best)], ['THIS YEAR', d.thisYear]].forEach(([label, value], i) => {
    o += text(436, 77 + i * 47, label, 10, C.dim, `${MONO} letter-spacing="1"`) + text(436, 98 + i * 47, value, 18, C.text, BOLD);
  });
  return svg(738, 222, o);
}

function streaks(days) {
  let best = 0, run = 0;
  for (const d of days) { run = d.count ? run + 1 : 0; best = Math.max(best, run); }
  // an empty today does not break the current streak yet
  let i = days.length - 1, current = 0;
  if (i >= 0 && !days[i].count) i--;
  while (i >= 0 && days[i].count) { current++; i--; }
  return { best, current };
}

async function liveData() {
  if (!token) throw new Error('Set GITHUB_TOKEN, or run with DEMO=1 for sample data');
  const profile = await api(`/users/${user}`);
  const all = [];
  for (let page = 1; ; page++) {
    const batch = await api(`/users/${user}/repos?sort=pushed&per_page=100&page=${page}`);
    all.push(...batch);
    if (batch.length < 100) break;
  }
  const repos = all.filter(r => !r.private && !r.fork && r.name.toLowerCase() !== user.toLowerCase());

  const found = [];
  for (const repo of repos.slice(0, 5)) {
    const list = await api(`/repos/${user}/${repo.name}/commits?per_page=5`).catch(() => []);
    found.push(...list.map(c => ({ date: c.commit.author.date, text: `${repo.name}: ${c.commit.message.split('\n')[0]}` })));
  }

  const query = `query($login:String!){user(login:$login){contributionsCollection{
    totalCommitContributions totalPullRequestContributions
    contributionCalendar{weeks{contributionDays{date weekday contributionCount}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', { method: 'POST', headers, body: JSON.stringify({ query, variables: { login: user } }) });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GraphQL: ${JSON.stringify(json.errors || json)}`);
  const cc = json.data.user.contributionsCollection;
  const days = cc.contributionCalendar.weeks.flatMap(w => w.contributionDays).map(x => ({ date: x.date, weekday: x.weekday, count: x.contributionCount }));
  const year = String(new Date(Date.now() + TZ_HOURS * 3600e3).getUTCFullYear());

  let avatar = '';
  try {
    const img = await fetch(`${profile.avatar_url}${profile.avatar_url.includes('?') ? '&' : '?'}s=24`);
    if (img.ok) avatar = `data:${img.headers.get('content-type')};base64,${Buffer.from(await img.arrayBuffer()).toString('base64')}`;
  } catch { /* the identicon is used instead */ }

  return {
    name: profile.name || user, followers: profile.followers, repoCount: profile.public_repos, avatar,
    stars: repos.reduce((n, r) => n + r.stargazers_count, 0),
    languages: [...new Set(repos.map(r => r.language).filter(Boolean))],
    projects: repos.map(r => ({ name: r.name, description: r.description, language: r.language, stars: r.stargazers_count })),
    commits: found.length ? found.sort((a, b) => b.date.localeCompare(a.date)).map(c => c.text) : ['no commits yet'],
    commitCount: cc.totalCommitContributions, prCount: cc.totalPullRequestContributions,
    days, weekday: days.at(-1).weekday, ...streaks(days),
    thisYear: days.filter(x => x.date.startsWith(year)).reduce((n, x) => n + x.count, 0),
  };
}

function demoData() {
  const days = Array.from({ length: 180 }, (_, i) => ({ count: i === 158 ? 2 : 0 }));
  return {
    name: user, followers: 1, repoCount: 1, avatar: '', stars: 0, languages: ['TypeScript'],
    projects: [{ name: 'imConnect', description: '', language: 'TypeScript', stars: 0 }],
    commits: ['imConnect: added some files'], commitCount: 1, prCount: 0,
    days, weekday: 4, best: 1, current: 0, thisYear: 2,
  };
}

async function main() {
  const d = process.env.DEMO ? demoData() : await liveData();
  for (const [file, draw] of Object.entries({ room, about, stats, projects, activity })) fs.writeFileSync(`${file}.svg`, draw(d));
  console.log('SVGs written');
}
main().catch(e => { console.error(e.message); process.exit(1); });
