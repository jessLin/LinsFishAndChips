import categories from './categories.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const page = new URL('../menu.html', import.meta.url);
const ids = new Set(['opening-hours', 'allergen-heading', 'year']);

function validateRecord({ id, name }) {
  assert(typeof id === 'string' && /^[a-z][a-z0-9-]*$/.test(id) && !ids.has(id),
    `Invalid or duplicate ID: ${id}`);
  ids.add(id);
  assert(typeof name === 'string' && name.trim(), `Missing name for ${id}`);
}

function escapeText(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function renderProduct(product) {
  validateRecord(product);
  const { id, name, pricePence } = product;
  assert(Number.isSafeInteger(pricePence) && pricePence >= 0, `Invalid price for ${id}`);
  return `     <div class="menu-item" data-product-id="${id}">
      <span>
       ${escapeText(name)}
      </span>
      <span class="price">
       £${(pricePence / 100).toFixed(2)}
      </span>
     </div>`;
}

function renderCategory(category) {
  validateRecord(category);
  const name = escapeText(category.name);
  return `    <section class="menu-category" id="${category.id}">
     <h2>
      ${name}
     </h2>
${category.products.map(renderProduct).join('\n')}
    </section>`;
}

const sections = categories.map(renderCategory);
assert(sections.length && categories.every(category => category.products.length), 'Empty menu or category');
const links = categories.map(({ id, name }) => `    <a href="#${id}">
     ${escapeText(name)}
    </a>`);

const html = readFileSync(page, 'utf8');
const start = '   <!-- Generated from data/menu.json by scripts/build-menu.mjs -->\n';
const end = '   <!-- End generated menu -->';
const from = html.indexOf(start);
const to = html.indexOf(end);
assert(from >= 0 && to > from, 'Missing menu markers');
const output = html.slice(0, from + start.length) + `   <nav aria-label="Menu categories" class="menu-navigation">
${links.join('\n')}
   </nav>
   <div class="menu-grid">
${sections.join('\n')}
   </div>
` + html.slice(to);

if (process.argv.includes('--check')) {
  assert(html === output, 'Run node scripts/build-menu.mjs to update menu.html');
} else {
  writeFileSync(page, output);
}
