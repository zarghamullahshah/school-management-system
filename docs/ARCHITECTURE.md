# Architecture — The Scholars School

## Data model (localStorage key `scholars-v1`)

```js
{
  students: [{
    id /* SCH-1001… */, name, guardian, phone,
    classId /* playgroup | kg | c1 | c5 | c6a | c10 */,
    admittedDate /* YYYY-MM-DD */
  }],
  challans: [{
    id /* ch-SCH-1001-2026-11 */, studentId, month /* YYYY-MM */,
    amount /* Rs */, dueDate /* YYYY-MM-DD */,
    status /* unpaid | paid */, paidDate /* YYYY-MM-DD | null */,
    method /* cash | JazzCash | bank transfer | null */
  }],
  attendance: [{
    id, studentId, classId, date /* YYYY-MM-DD */,
    status /* present | absent | leave */
  }],
  settings: { name, city, area, phone, open, close, session }
}
```

Fee levels: Early Years Rs 2,500 (Playgroup–KG), Primary
Rs 3,500 (Class 1 & Class 5), Middle Rs 4,500 (Class 6-A), Matric
Rs 5,500 (Class 10). Classes (6) and teachers (8) are fixed
reference data in `js/store.js`, not stored state.

A challan's *display* status is derived, never stored: `paid`
when paid, `overdue` when unpaid and today is past the due date,
otherwise `unpaid`.

## Rules

- A pupil enrols into a class: admission date is today, student
  ID is the next SCH number (SCH-1049 after the seed). Enrolling
  issues a challan for the current month at once, amount from the
  class fee plan, due on the 10th.
- Attendance: one record per pupil per date; marking again
  replaces the status. The register is taken per class and is
  counted against the roll, not the marked pupils:
  `registerSummary(records, pupils, date)` returns present /
  absent / leave / marked / total, where total is the class (8)
  or the whole school (48). Class attendance % is present as a
  share of all records for that class, to one decimal place; no
  records means no percentage.
- School days are Monday to Saturday; Sundays are skipped when
  computing the last 3 school days.
- A challan can only be issued once per pupil per month. Paying
  records the method and the date; paying a paid challan changes
  nothing. Month collection = the paid challans only; outstanding
  = the rest.
- Removing a pupil removes their challans and register entries.
- Seed data (48 pupils, 8 per class; November 2026 challans with
  36 paid — seed index a multiple of 4 plus 3 is unpaid — December
  2026 challans with 12 paid early — seed index a multiple of 4 —
  and attendance for the last 3 school days for Class 1 and Class 6-A
  on the rule absent when `(pupilIndex + daysAgo) % 10 === 0`,
  on leave when `(pupilIndex + daysAgo) % 7 === 0`) is generated
  relative to the day the page first loads, so the landing
  numbers — 48 pupils, 6 classes, 8 teachers, 83.3% attendance,
  this month's collection — are computed from the seed, never typed.
  Tests pin them.

## Flows

- **Visitor** (index): photo hero, class cards, teacher cards,
  fee cards, how it works, finale. Everything on
  the page is in the HTML; JavaScript only animates the counters
  and fills the live "present today" and "this month's fees" lines.
- **Principal / office** (app): five tabs. Students — search,
  filter by class or a teacher's classes, enrol, remove. Classes —
  one card per class with room, teacher, fee and pupils on roll;
  "View roster", "Take register" and "Enrol here" jump to the right
  view with that class already chosen. Attendance —
  class and date, mark present / absent / leave, class % and
  CSV export. Fees — month selector, challan table with status
  pills, mark paid, collected / outstanding totals, CSV export.
  Teachers — the eight teachers with classes and subjects;
  "View roster" filters the pupil list to that teacher's
  classes. KPIs on top: pupils on roll, present today, this
  month's collection, unpaid challans.
- All pages read and write the same store, so an enrolment in
  the app moves the pupil count, the challans and the register
  at once.

## Conventions

- Zero dependencies, no build step. Pages at root, `css/`, `js/`,
  `assets/`, `test/`, `docs/` — same shape as the restaurant,
  barber, café and gym systems.
- Pure logic lives in `js/store.js` and is exported for Node tests;
  page scripts only wire the DOM to that logic.
- `localStorage` is the store; if it is unavailable the seed data
  is used in memory for the session.
- Photos live in `assets/` as local files (Pexels free stock, see
  `assets/CREDITS.md`); nothing is hotlinked.
- Prices in Pakistani rupees, times in 24-hour format, dates
  `YYYY-MM-DD`, fee months `YYYY-MM`.
- Commit messages read like a human developer wrote them.
