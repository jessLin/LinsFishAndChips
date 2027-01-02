# Updating the menu

Edit category names and display order in `data/categories.json`. Keep IDs stable
for links on both pages. Each category needs a matching group in `data/menu.json`.
Move products between groups there. The allergen page follows the menu and
lists each referenced profile once per category, in first appearance order.
Run `node scripts/build.mjs` after changes to regenerate both pages.

Edit products in `data/menu.json` in display order. Use whole pence for prices (£8.10 is 810).
Keep each product's ID when renaming, repricing, moving or reordering it.
Give each new product or size a fresh ID. The initial range is prod-0001 through
prod-0041. Never reuse a retired ID. Category IDs are public links.

From the project root with Node.js 18 or newer, run

    node scripts/build-menu.mjs
    node scripts/build-menu.mjs --check

Commit the JSON and updated menu.html together. The script replaces only the
marked menu area, including category links. Edit its markup in scripts/build-menu.mjs.
The published page needs no Node.js or browser JavaScript to display products.

# Updating opening hours

Edit `data/opening-hours.json` using 24-hour UK local times. Each pair is
a start and end on the same day. List sessions in order. An empty list
means closed. A specialHours entry replaces the entire regular day for
that YYYY-MM-DD date. Include a message for the live status on the home page.

Run these commands from the project root after editing.

    node scripts/build-hours.mjs
    node scripts/build-hours.mjs --check

Commit the JSON, generated js/opening-hours.js and any changes to index.html,
contact.html and menu.html together. The HTML listings show regular hours only.

# Shared allergen profiles

Use `node scripts/build.mjs` to regenerate all pages and
`node scripts/build.mjs --check` to check them without writing changes.

Each menu product references a stable profile ID in `data/allergens.json`.
Share profiles only for verified equivalents. Plain chip sizes and cones use
`alg-006`. Chips Butty has its own profile `alg-007`. Never renumber profiles
when changing their display order. A missing or unknown profile reference stops the build. Never infer a match from a similar name.

The numbers in `marks` match the legend and icon filenames. An empty list
means no marks recorded and does not establish absence. A null marks value
requires a note, as with drinks whose labels must be checked individually.
Shared frying and kitchen warnings remain in allergens.html.

Retired product IDs

- `prod-0041` was the generic cold drink can. Individual drinks start at `prod-0042`.
