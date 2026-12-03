# Changelog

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
