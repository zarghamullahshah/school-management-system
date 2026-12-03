# The Scholars School — school management system

A working school management system: admissions, daily attendance
registers, monthly fee challans and teachers, as a self-contained
web app. No build step, no dependencies — open it and run the
school office.

**Live demo:** https://zarghamullahshah.github.io/school-management-system/

## What works

- **Landing page** (`index.html`) — full-bleed photo hero, a class
  marquee, three photo class cards (Early Years, Primary, Middle
  &amp; Matric) with monthly fees, three teacher photo cards, four
  fee cards by level, a full-bleed photo band, how it works and a
  giant-type finale. Every number on the page comes from the seed
  data (48 pupils, 6 classes, 8 teachers, 83.3% attendance this
  week, Rs 132,000 collected in November, 12 challans unpaid) and
  is pinned by tests.
- **School app** (`app.html`) — KPIs on top (pupils on roll,
  present today, November collection, unpaid challans) and four
  tabs:
  - **Students** — search, filter by a teacher's classes, enrol a
    pupil (name, guardian, phone, class — gets a student ID like
    SCH-1049 and a challan for the current month at once), remove.
  - **Attendance** — pick a class and a date, mark every pupil
    present / absent / on leave; the register is saved per date
    and marking again replaces the earlier mark. Class attendance
    % is calculated from the real records, plus CSV export.
  - **Fees** — monthly challans by month (November 2026 seeded),
    status pills (paid / unpaid / overdue past the 10th), mark
    paid with a method (cash / JazzCash / bank transfer),
    collected and outstanding totals, CSV export.
  - **Teachers** — all eight teachers with their classes,
    subjects and years; "View roster" opens the pupil list for
    that teacher's classes only.
- **Persistence** — everything saves to `localStorage` on the
  device (key `scholars-v1`), so enrolments, registers and
  payments survive a refresh.

## Run it

Open `index.html` in any browser, or serve the folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

## Test it

```sh
node --test test/logic.test.js
```

20 tests cover fee levels and the fee for every class, school-day
math (Sundays skipped), enrolment and student IDs, pupil search,
attendance upserts and percentages, challan status (unpaid /
overdue past the due date / paid), paying a challan, issuing
challans without duplicates, monthly collection and outstanding
totals, both CSV exports and `formatRs`. Three more pin the seed
(48 pupils, 8 per class, 36 of 48 November challans paid,
Rs 132,000 collected, 40 present of 48 register records) and the
landing page's numbers to that seed, so the stats can never drift
from the real data.

## Structure

```
school-management-system/
├── index.html          landing page (photo hero, class marquee,
│                       photo class + teacher cards, fee cards,
│                       photo band, how it works, finale)
├── app.html            school app: students, attendance, fees, teachers
├── assets/             local photos (Pexels free stock) + CREDITS.md
├── css/
│   └── main.css        tokens, layout, motion (IntersectionObserver reveals,
│                       counters, sticky nav, prefers-reduced-motion)
├── js/
│   ├── store.js        data layer + pure school logic (unit tested)
│   ├── common.js       reveals, counters, nav, toast
│   ├── landing.js      landing page wiring (live register + fees lines)
│   └── app.js          school app dashboard wiring
├── test/
│   └── logic.test.js   node --test suite
└── docs/
    └── ARCHITECTURE.md data model, rules, flows, conventions
```

## Design

Warm cream background, dark green ink, one deep green accent,
serif display type — a school prospectus, not a template. Motion
follows the playbook in `~/workspace/github-daily/DESIGN_PLAYBOOK.md`:
24px one-shot reveals, easeOutCubic counters, 160–200ms hover
lifts, transform/opacity only. The hero is a real photograph of a
classroom (local file in `assets/`, never hotlinked), the class
and teacher cards carry real photos, and every stat on the page is
a real number from the seed data.

## Business

The Scholars School, College Road, Sahiwal, Punjab. Playgroup to
Class 10, Mon–Sat 08:00–14:30, session 2026–27. Monthly fees:
Early Years Rs 2,500, Primary Rs 3,500, Middle Rs 4,500, Matric
Rs 5,500 — due on the 10th of the month. Cash, JazzCash and bank
transfer at the office.
