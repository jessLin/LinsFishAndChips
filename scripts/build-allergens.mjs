import categories from './categories.mjs';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const file = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const { legend, profiles } = JSON.parse(read('data/allergens.json'));
const byId = new Map(profiles.map(profile => [profile.id, profile]));
assert.equal(byId.size, profiles.length, 'Duplicate allergen profile ID');

// Use the first appearance of each profile in the menu for display order.
const groups = categories.map(({ id, name, products }) => {
  const refs = new Set(products.map(product => product.allergenProfileId));
  const entries = Array.from(refs, ref => {
    assert(byId.has(ref), 'Missing allergen profile in ' + id + ': ' + ref);
    return byId.get(ref);
  });
  return { id, name, profiles: entries };
});

function escapeText(value) {
  assert(typeof value === 'string' && value.trim(), 'Missing allergen text');
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function icon(key, indent) {
  assert(Number.isInteger(key) && key >= 1 && key <= 14, 'Invalid allergen number: ' + key);
  return `${indent}<span class="allergen-icon">
${indent} <img alt="" height="48" src="images/allergens/allergen-${key}.png" width="48"/>
${indent} <span>
${indent}  ${escapeText(legend[key])}
${indent} </span>
${indent}</span>`;
}

function renderProfile({ id, name, marks, note }, hideName) {
  assert(/^alg-\d+$/.test(id), 'Invalid profile: ' + id);
  if (marks === null) {
    return `     <dt${hideName ? ' hidden' : ''}>${escapeText(name)}</dt>
     <dd>
       ${escapeText(note)}
     </dd>`;
  }
  assert(Array.isArray(marks) && new Set(marks).size === marks.length, 'Invalid marks for ' + id);
  const icons = marks.length ? `
      <div class="allergen-marks">
${marks.map(key => icon(key, '       ')).join('\n')}
      </div>` : '';
  const warning = note ? `
      <span class="allergen-check">
       ${escapeText(note)}
      </span>` : '';
  return `     <dt>
      ${escapeText(name)}
     </dt>
     <dd>
      <p>
       ${marks.length ? 'Recorded marks:' : 'No marks recorded — not an allergen-free claim.'}
      </p>${icons}${warning}
     </dd>`;
}

assert.equal(Object.keys(legend).length, 14);
const content = `   <div class="allergen-legend">
${Array.from({ length: 14 }, (_, i) => icon(i + 1, '    ')).join('\n')}
   </div>
${groups.map(group => `   <details id="${group.id}">
    <summary>
     ${escapeText(group.name)}
    </summary>
    <dl>
${group.profiles.map(profile => renderProfile(profile, profile.name === group.name)).join('\n')}
    </dl>
   </details>`).join('\n')}`;

const html = read('allergens.html');
const region = /<!-- Generated allergen profiles -->[\s\S]*?<!-- End allergen profiles -->/;
assert(region.test(html), 'Missing allergen markers');
const output = html.replace(region, () => `<!-- Generated allergen profiles -->
${content}
   <!-- End allergen profiles -->`);
if (process.argv.includes('--check')) {
  assert(html === output, 'Run node scripts/build-allergens.mjs to update allergens.html');
} else {
  writeFileSync(file('allergens.html'), output);
}
