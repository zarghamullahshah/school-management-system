# Changelog

## [Unreleased]

### Added

- Break up the dark slab at the bottom of the landing (2026-12-11): the How-it-works band, the finale and the footer were all dark green one after another. The finale is light now — cream background, dark green type — so the bottom of the page alternates dark, light, dark.
- Bigger tap targets and a nav that fits a phone (2026-12-11): the attendance and pager buttons were ~28px tall and the nav pill crowded the brand at 360px. In-app buttons are 40px or taller now, the nav pill just says "School app", and the brand shrinks a little on small screens so brand and pill fit side by side. Checked by reading the styles, not on a real phone.
- Hero lines read true without JavaScript (2026-12-09): the register
  and fees lines said "Loading…" and never resolved with JS off, and
  the fees line still said November. Both now carry the seeded
  figures in the HTML — today's register and December's collection —
  and the next student ID is filled live from the roll instead of
  going stale on the first enrolment.
- Page the Students and Fees tables (2026-12-07): both rendered all 48 rows with no pager. Both now page at 15 rows through a shared `paginate()` helper, so search and filters keep working across pages, and changing the search, class, teacher or fees-month filter resets to page 1. Both footers now link "College Road, Sahiwal, Punjab" to a Google Maps search for the school.
- Classes tab in the school app: one card per class (Playgroup, KG,
  Class 1, Class 5, Class 6-A, Class 10) with its photo, room, class
  teacher, monthly fee and pupils on roll, live from the store — an
  enrolment moves the count at once. "View roster" opens the pupil
  list filtered to that class, "Take register" opens its register,
  and "Enrol here" opens the Admit form with the class already
  chosen. The Students tab gains a class filter to match, and
  "View roster" on a teacher clears the class filter so the roster
  is never hidden by an earlier filter.
- The Admit form now preselects the exact class from the landing
  page: every class card carries an "Enrol a child" button linking
  to `app.html?enrol=Class%201` (and so on). New `parseEnrolParam`
  and `classByName` in the store resolve the link to a class id;
  a name that matches no class preselects nothing. The fee cards'
  `?level=…` links keep working as before.

### Fixed

- Attendance opens on a real register now: only Class 1 and Class
  6-A had seeded registers, so the Attendance tab defaulted to
  Playgroup and showed "No register taken yet" with "0 present of
  0" — while the hero claimed 83.3% attendance. All six classes
  now have seeded registers for the last 3 school days (144
  records: 120 present, 6 absent, 18 on leave — still 83.3%), so
  Playgroup opens marked and its week figure matches the hero.
  Pinned by the updated seed test.
- Attendance headline counted marked pupils instead of the roll: the
  KPI said "12 of 16 present today" while the register said no
  register had been taken, and the denominator grew with every mark.
  New `registerSummary(records, pupils, date)` counts present /
  absent / leave / marked against the roll (8 per class, 48 whole
  school), and the register summary names its date and marked count.
  The KPI now reads "12 of 48" and an untaken register reads
  "No register taken for 2026-12-04 yet."
- December 2026 had no challans at all. The seed now issues December
  challans for all 48 pupils (12 paid early on the 1st–3rd, 36
  unpaid, due 10 December — Rs 44,000 collected, Rs 132,000
  outstanding), and the app's KPIs and fees tab default to the
  current month instead of November.
- Logo: the "SS" tile rendered dark-on-dark with the first letter
  clipped (the `.brand span` rule outranked `.brand-mark`). Replaced
  with a real `assets/logo.svg` (open book in school green) on both
  pages; the nav "Open the school app" pill had the same specificity
  bug and is fixed the same way.
- Fee cards overstated the classes (Classes 1–5, 6–8, 9–10) — the
  school runs only Playgroup, KG, Class 1, Class 5, Class 6-A and
  Class 10. Fee levels, fee cards and class cards now name the real
  classes, and the landing shows six class cards, one per class,
  instead of three cards merging non-adjacent classes.
- Photos: the hero showed another school's pupils ("ISP"
  sweatshirts, "School ID → 0405" board) and the middle-class photo
  showed pupils who could not be from Sahiwal. Both replaced with
  Pexels classroom shots taken from behind, with no branding or
  readable text; the fees banner that reused the middle-class photo
  is removed. The three teacher photos showed the wrong people (one
  woman pictured twice, one teacher shot from behind) and no fitting
  teacher portraits exist in free stock, so teacher cards now use
  monogram tiles — all eight teachers are shown on the landing.
- Icons: none existed anywhere. Inline SVG icon set (`.ic`) added
  to the nav, hero stats, class and teacher cards, fee cards, steps,
  app tabs and KPIs, footer and buttons.
- Structure: "Enrol a child" buttons now preselect the fee level
  (`app.html?level=…`) and, from each class card, the exact class
  (`app.html?enrol=…`); teacher and roster links deep-link to their
  tab (`?tab=…`); the register's class/date controls stick under the
  nav while scrolling a long register; the empty dark band between
  "How it works" and the finale is trimmed; the footer phone is a
  `tel:` link and an admissions email is added.
- Tests: 27 passing (was 24) — new coverage for `classByName`,
  `parseEnrolParam` and `classesSummary` (all six real classes,
  live pupil counts, one enrolment moving one class only).

## 1.0.0 — 2026-11-30

- Landing page: full-bleed photo hero, class-name marquee, three
  photo class cards with monthly fees, three teacher photo cards,
  four fee cards by level (Early Years to Matric), full-bleed
  photo band, how it works and a giant-type finale. All images
  local in `assets/`, none hotlinked; nav stays dark-on-light at
  all times.
- School app: KPIs (pupils on roll, present today, November
  collection, unpaid challans) and four tabs — Students (search,
  filter by teacher, enrol with student ID and challan issued at
  once, remove), Attendance (register per class and date, present
  / absent / leave with upserts, class % from real records, CSV
  export), Fees (monthly challans, paid / unpaid / overdue
  statuses, mark paid by cash / JazzCash / bank transfer,
  collected and outstanding totals, CSV export), Teachers (all
  eight with classes and subjects, "View roster" filters the
  pupil list). Everything persists to localStorage.
- Seed data: 48 pupils across 6 classes (8 each, Playgroup to
  Class 10), 8 teachers, November 2026 challans (36 paid, 12
  unpaid — Rs 132,000 collected, Rs 44,000 outstanding), and
  attendance for the last 3 school days for Class 1 and Class 6-A
  (40 present, 2 absent, 6 on leave — 83.3%).
- 20 unit tests for the fee, attendance and challan logic, all
  passing.
