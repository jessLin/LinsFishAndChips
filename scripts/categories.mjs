import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = name => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url), 'utf8'));
const menu = load('menu');
const productsByCategory = new Map(menu.map(group => [group.id, group.products]));
assert.equal(productsByCategory.size, menu.length, 'Duplicate menu group');

const categories = load('categories').map(({ id, name }) => {
  assert(typeof id === 'string' && /^[a-z][a-z0-9-]*$/.test(id), 'Invalid category ID');
  assert(typeof name === 'string' && name.trim(), 'Missing category name for ' + id);
  const products = productsByCategory.get(id);
  assert(Array.isArray(products) && products.length, 'Missing, repeated or empty category: ' + id);
  productsByCategory.delete(id);
  return { id, name, products };
});
assert(categories.length && !productsByCategory.size, 'Check category IDs in menu.json and categories.json');
export default categories;
