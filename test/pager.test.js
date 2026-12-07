/* The Scholars School — pager + footer-map static tests.
   The pager lives in js/app.js (DOM code, no harness here), so these
   tests read the pages and the script instead of driving the UI.
   Run: node --test test/pager.test.js */

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function repoFile(rel) {
  return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
}

test('students and fees tables page at 15 rows with working controls', () => {
  const app = repoFile('app.html');
  assert.ok(app.includes('<div class="pager" id="students-pager"></div>'),
    'students table has no pager mount');
  assert.ok(app.includes('<div class="pager" id="fees-pager"></div>'),
    'fees table has no pager mount');
  const js = repoFile('js/app.js');
  assert.ok(js.includes('var PAGE_SIZE = 15;'), 'page size is not 15');
  assert.ok(js.includes('function paginate(list, page)'), 'paginate helper missing');
  assert.ok(js.includes("renderPager('students-pager', paged, 'pupils'"),
    'students render does not draw its pager');
  assert.ok(js.includes("renderPager('fees-pager', paged, 'challans'"),
    'fees render does not draw its pager');
  /* Search and filters reset to page 1 — page 2 of a search is the
     search's page 2, never the old page of the unfiltered list. */
  assert.ok(js.includes("studentSearch.addEventListener('input', function () { studentPage = 1;"),
    'student search does not reset the page');
  assert.ok(js.includes("classFilter.addEventListener('change', function () { studentPage = 1;"),
    'class filter does not reset the page');
  assert.ok(js.includes("teacherFilter.addEventListener('change', function () { studentPage = 1;"),
    'teacher filter does not reset the page');
  assert.ok(js.includes("feesMonth.addEventListener('change', function () { feesPage = 1;"),
    'month change does not reset the fees page');
  const css = repoFile('css/main.css');
  assert.ok(css.includes('.pager {'), 'pager has no stylesheet rule');
});

test('paginate slices 15 a page and clamps out-of-range pages', () => {
  const js = repoFile('js/app.js');
  const m = js.match(/function paginate\(list, page\) \{[\s\S]*?\n  \}/);
  assert.ok(m, 'paginate helper not found');
  /* The helper reads PAGE_SIZE from its scope, so the eval carries
     the same 15 the app uses — the test above pins that value. */
  const paginate = eval('var PAGE_SIZE = 15; (' + m[0].replace('function paginate', 'function') + ')'); // eslint-disable-line no-eval
  const list = Array.from({ length: 48 }, (_, i) => i);
  assert.deepEqual(paginate(list, 1).rows, list.slice(0, 15));
  assert.equal(paginate(list, 1).pages, 4);
  assert.equal(paginate(list, 4).from, 46);
  assert.equal(paginate(list, 4).to, 48);
  assert.equal(paginate(list, 4).rows.length, 3);
  assert.equal(paginate(list, 9).page, 4); /* clamps to the last page */
  assert.equal(paginate(list, 0).page, 1); /* clamps to the first page */
  assert.deepEqual(paginate([], 1), { rows: [], page: 1, pages: 1, total: 0, from: 0, to: 0 });
});

test('both footers link the school address to a map', () => {
  ['index.html', 'app.html'].forEach((page) => {
    const html = repoFile(page);
    assert.ok(html.includes('https://www.google.com/maps/search/?api=1&query=The+Scholars+School+College+Road+Sahiwal'),
      page + ' footer has no map link');
  });
});
