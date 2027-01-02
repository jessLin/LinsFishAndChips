import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const file = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const { openingHours, specialHours } = JSON.parse(read('data/opening-hours.json'));
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function minutes(time) {
  assert(typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time), 'Invalid time: ' + time);
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}

function sessions(hours, label) {
  assert(Array.isArray(hours), 'Missing hours for ' + label);
  let previousEnd = 0;
  return hours.map(pair => {
    assert(Array.isArray(pair) && pair.length === 2, 'Expected a time pair for ' + label);
    const [start, end] = pair.map(minutes);
    assert(start >= previousEnd && end > start, 'Check session order for ' + label);
    previousEnd = end;
    return [start, end];
  });
}

assert.equal(Object.keys(openingHours).length, 7);
const weekly = {};
for (const day of days) {
  const key = day.slice(0, 3);
  weekly[key] = sessions(openingHours[key], day);
}
const overrides = {};
for (const [date, { hours, message }] of Object.entries(specialHours)) {
  assert(/^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(date).toISOString().startsWith(date), 'Invalid date: ' + date);
  assert(typeof message === 'string', 'Missing message for ' + date);
  overrides[date] = { hours: sessions(hours, date), message };
}

function display(time) {
  const hour = Math.floor(time / 60);
  return (hour % 12 || 12) + ':' + String(time % 60).padStart(2, '0') + (hour >= 12 ? ' pm' : ' am');
}

const rows = days.map(day => ({
  day,
  lines: weekly[day.slice(0, 3)].map(pair => pair.map(display).join(' – '))
}));
const menu = rows.map(({ day, lines }) => `    <div class="menu-item">
     <strong>
      ${day}
     </strong>
     <span${lines.length ? '' : ' style="color: #b34848"'}>
      ${lines.length ? lines.join('\n      <br/>\n      ') : 'Closed'}
     </span>
    </div>`).join('\n');

// Group consecutive days with identical sessions, starting on Sunday.
const groups = [];
for (const { day, lines } of [rows[6], ...rows.slice(0, 6)]) {
  const times = lines.join('<br>');
  if (groups.at(-1)?.times === times) groups.at(-1).days.push(day);
  else groups.push({ days: [day], times });
}
function summary(contact) {
  const ordered = [...groups.filter(g => g.times), ...groups.filter(g => !g.times)];
  return ordered.map(({ days, times }) => {
    const label = days.length > 2 ? days[0] + ' – ' + days.at(-1) : days.join(' &amp; ');
    if (times) return `<p><strong>${label}</strong><br>${times}</p>`;
    return contact ? `<p><strong>${label}:</strong> Closed</p>` : `<p>${label}: Closed</p>`;
  }).join('');
}

const outputs = new Map();
outputs.set('js/opening-hours.js', `// Generated from data/opening-hours.json by scripts/build-hours.mjs
const openingHours = ${JSON.stringify(weekly)};
const specialHours = ${JSON.stringify(overrides)};
`);
// Refresh cached assets when the schedule, status logic or display changes.
const version = createHash('sha256')
  .update(outputs.get('js/opening-hours.js'))
  .update(read('js/script.js'))
  .update(read('css/style.css'))
  .digest('hex').slice(0, 12);
for (const page of ['index.html', 'contact.html', 'menu.html']) {
  const html = read(page).replace(
    /"(js\/opening-hours\.js|js\/script\.js|css\/style\.css)(?:\?v=[a-f0-9]+)?"/g,
    `"$1?v=${version}"`
  );
  const marker = /<!-- weekly hours -->[\s\S]*?<!-- end weekly hours -->/;
  assert(marker.test(html), 'Missing weekly hours markers in ' + page);
  const content = page === 'menu.html' ? '\n' + menu + '\n' : summary(page === 'contact.html');
  outputs.set(page, html.replace(marker, '<!-- weekly hours -->' + content + '<!-- end weekly hours -->'));
}
for (const [path, content] of outputs) {
  if (process.argv.includes('--check')) assert(read(path) === content, 'Out of date: ' + path);
  else writeFileSync(file(path), content);
}
