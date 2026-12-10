/* The Scholars School — unit tests for the fee, attendance and
   challan logic (node --test).
   All dates are fixed (2026-11-30 is "today" in the fixtures) so the
   suite never depends on the day it runs. */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../js/store.js');

const TODAY = '2026-11-30';
const MONTH = '2026-11';

function student(id, classId) {
  return { id, name: 'Test Pupil', guardian: 'Test Guardian', phone: '0321-0000000', classId, admittedDate: '2026-11-01' };
}

test('fee levels are 2,500 / 3,500 / 4,500 / 5,500 by level', () => {
  assert.equal(S.feeByLevel('early').fee, 2500);
  assert.equal(S.feeByLevel('primary').fee, 3500);
  assert.equal(S.feeByLevel('middle').fee, 4500);
  assert.equal(S.feeByLevel('matric').fee, 5500);
  assert.equal(S.feeByLevel('early').range, 'Playgroup – KG');
  assert.equal(S.feeByLevel('bogus'), null);
});

test('feeForClass maps every class to its level fee', () => {
  assert.equal(S.feeForClass('playgroup'), 2500);
  assert.equal(S.feeForClass('kg'), 2500);
  assert.equal(S.feeForClass('c1'), 3500);
  assert.equal(S.feeForClass('c5'), 3500);
  assert.equal(S.feeForClass('c6a'), 4500);
  assert.equal(S.feeForClass('c10'), 5500);
  assert.equal(S.feeForClass('bogus'), null);
});

test('lastSchoolDays skips Sundays', () => {
  /* 2026-11-30 is a Monday; the two school days before it are
     Saturday 28th and Friday 27th — Sunday 29th is skipped. */
  assert.deepEqual(S.lastSchoolDays(3, '2026-11-30'), ['2026-11-30', '2026-11-28', '2026-11-27']);
  /* From a Sunday itself, the count starts on Saturday. */
  assert.deepEqual(S.lastSchoolDays(3, '2026-11-29'), ['2026-11-28', '2026-11-27', '2026-11-26']);
  assert.equal(S.lastSchoolDays(1, TODAY).length, 1);
});

test('enrolStudent assigns the next SCH id and the right class', () => {
  const students = [student('SCH-1001', 'c1')];
  const res = S.enrolStudent(students, {
    name: 'New Pupil', guardian: 'New Guardian', phone: '0321-1111111', classId: 'c5'
  }, TODAY);
  assert.equal(res.student.id, 'SCH-1002');
  assert.equal(res.student.classId, 'c5');
  assert.equal(res.student.admittedDate, TODAY);
  assert.equal(res.student.guardian, 'New Guardian');
  assert.equal(res.students.length, 2);
  assert.equal(students.length, 1); // original untouched
  assert.equal(S.enrolStudent(students, { name: 'X', guardian: 'Y', phone: '1', classId: 'bogus' }, TODAY).student, null);
});

test('student ids stay unique across the seed and new enrolments', () => {
  const st = S.seedState();
  const ids = new Set(st.students.map((s) => s.id));
  assert.equal(ids.size, st.students.length);
  ids.forEach((id) => assert.match(id, /^SCH-\d+$/));
  const res = S.enrolStudent(st.students, { name: 'Extra', guardian: 'G', phone: '0321-3333333', classId: 'kg' }, TODAY);
  assert.ok(!ids.has(res.student.id));
  assert.equal(res.student.id, 'SCH-1049');
});

test('searchStudents matches name, id, guardian and phone', () => {
  const students = [
    student('SCH-1001', 'c1'),
    { id: 'SCH-1002', name: 'Ayan Ali', guardian: 'Imran Ali', phone: '0321-5550100', classId: 'kg', admittedDate: TODAY },
  ];
  students[0].name = 'Zainab Fatima';
  assert.equal(S.searchStudents(students, 'zainab').length, 1);
  assert.equal(S.searchStudents(students, 'SCH-1002').length, 1);
  assert.equal(S.searchStudents(students, 'imran').length, 1);
  assert.equal(S.searchStudents(students, '5550100').length, 1);
  assert.equal(S.searchStudents(students, 'nobody').length, 0);
  assert.equal(S.searchStudents(students, '').length, 2);
});

test('markAttendance upserts one record per pupil per date', () => {
  let records = [];
  let res = S.markAttendance(records, 'SCH-1001', 'c1', TODAY, 'present');
  assert.equal(res.record.status, 'present');
  assert.equal(res.records.length, 1);
  records = res.records;
  res = S.markAttendance(records, 'SCH-1001', 'c1', TODAY, 'absent');
  assert.equal(res.record.status, 'absent'); // same day, replaced
  assert.equal(res.records.length, 1);
  res = S.markAttendance(res.records, 'SCH-1001', 'c1', '2026-11-28', 'leave');
  assert.equal(res.records.length, 2); // another day is a new record
  res = S.markAttendance(res.records, 'SCH-1001', 'c1', TODAY, 'sleeping');
  assert.equal(res.record, null); // not a real status
  assert.equal(res.records.length, 2);
  assert.equal(S.attendanceFor(res.records, 'c1', TODAY).length, 1);
  assert.equal(S.attendanceFor(res.records, 'c6a', TODAY).length, 0);
});

test('registerSummary counts the register against the roll, not the marked pupils', () => {
  const pupils = [student('SCH-1001', 'c1'), student('SCH-1002', 'c1'), student('SCH-1003', 'c1')];
  const recs = [
    { studentId: 'SCH-1001', classId: 'c1', date: TODAY, status: 'present' },
    { studentId: 'SCH-1002', classId: 'c1', date: TODAY, status: 'absent' },
    { studentId: 'SCH-1001', classId: 'c1', date: '2026-11-28', status: 'present' }, // another day: ignored
    { studentId: 'SCH-9999', classId: 'c1', date: TODAY, status: 'present' }, // not on the roll: ignored
  ];
  const s = S.registerSummary(recs, pupils, TODAY);
  assert.equal(s.present, 1);
  assert.equal(s.absent, 1);
  assert.equal(s.leave, 0);
  assert.equal(s.marked, 2); // two of the three pupils marked
  assert.equal(s.total, 3); // the roll, not the marked count
  assert.equal(s.pct, 33.3); // 1 present of 3 on roll
  const none = S.registerSummary([], pupils, TODAY);
  assert.equal(none.marked, 0);
  assert.equal(none.total, 3);
  assert.equal(none.pct, 0);
  assert.equal(S.registerSummary([], [], TODAY).pct, null);
});

test('monthLabel names the month', () => {
  assert.equal(S.monthLabel('2026-11'), 'November 2026');
  assert.equal(S.monthLabel('2026-12'), 'December 2026');
  assert.equal(S.monthLabel('bogus'), 'bogus');
});

test('attendanceSummary counts present, absent and leave, and the percentage', () => {
  const recs = [
    { status: 'present' }, { status: 'present' }, { status: 'present' }, { status: 'present' },
    { status: 'absent' }, { status: 'leave' },
  ];
  const s = S.attendanceSummary(recs);
  assert.equal(s.present, 4);
  assert.equal(s.absent, 1);
  assert.equal(s.leave, 1);
  assert.equal(s.total, 6);
  assert.equal(s.pct, 66.7); // 4 of 6
  const empty = S.attendanceSummary([]);
  assert.equal(empty.total, 0);
  assert.equal(empty.pct, null);
});

test('classAttendance filters by class and by dates', () => {
  const recs = [
    { studentId: 'SCH-1001', classId: 'c1', date: TODAY, status: 'present' },
    { studentId: 'SCH-1002', classId: 'c1', date: TODAY, status: 'absent' },
    { studentId: 'SCH-1003', classId: 'c6a', date: TODAY, status: 'present' },
    { studentId: 'SCH-1001', classId: 'c1', date: '2026-11-28', status: 'present' },
  ];
  assert.equal(S.classAttendance(recs, 'c1').total, 3);
  assert.equal(S.classAttendance(recs, 'c1', [TODAY]).total, 2);
  assert.equal(S.classAttendance(recs, 'c1', [TODAY]).pct, 50);
  assert.equal(S.classAttendance(recs, 'c6a').total, 1);
  assert.equal(S.classAttendance(recs, 'c10').total, 0);
});

test('challan status: unpaid before the due date, overdue after it', () => {
  const unpaid = { id: 'ch-1', studentId: 'SCH-1001', month: MONTH, amount: 3500, dueDate: '2026-11-10', status: 'unpaid', paidDate: null, method: null };
  assert.equal(S.challanStatus(unpaid, '2026-11-05'), 'unpaid');
  assert.equal(S.challanStatus(unpaid, '2026-11-10'), 'unpaid'); // due day itself is not overdue
  assert.equal(S.challanStatus(unpaid, '2026-11-11'), 'overdue');
  assert.equal(S.challanStatus(unpaid, TODAY), 'overdue');
  const paid = Object.assign({}, unpaid, { status: 'paid', paidDate: '2026-11-03', method: 'cash' });
  assert.equal(S.challanStatus(paid, TODAY), 'paid');
});

test('markPaid moves a challan unpaid to paid and records how', () => {
  let challans = [
    { id: 'ch-SCH-1001-2026-11', studentId: 'SCH-1001', month: MONTH, amount: 3500, dueDate: '2026-11-10', status: 'unpaid', paidDate: null, method: null },
    { id: 'ch-SCH-1002-2026-11', studentId: 'SCH-1002', month: MONTH, amount: 3500, dueDate: '2026-11-10', status: 'paid', paidDate: '2026-11-02', method: 'cash' },
  ];
  const res = S.markPaid(challans, 'ch-SCH-1001-2026-11', 'JazzCash', '2026-11-12');
  assert.equal(res.ok, true);
  const paid = res.challans.find((c) => c.id === 'ch-SCH-1001-2026-11');
  assert.equal(paid.status, 'paid');
  assert.equal(paid.method, 'JazzCash');
  assert.equal(paid.paidDate, '2026-11-12');
  assert.equal(challans[0].status, 'unpaid'); // original untouched
  const again = S.markPaid(res.challans, 'ch-SCH-1001-2026-11', 'cash', '2026-11-13');
  assert.equal(again.ok, false); // already paid: nothing changes
  assert.equal(S.markPaid(res.challans, 'ch-nope', 'cash', TODAY).ok, false);
});

test('issueChallan charges the class fee and never issues twice', () => {
  let challans = [];
  const s = student('SCH-1001', 'c6a');
  const first = S.issueChallan(challans, s, MONTH, '2026-11-10');
  assert.equal(first.challan.amount, 4500); // Class 6-A is Middle
  assert.equal(first.challan.dueDate, '2026-11-10');
  assert.equal(first.challan.status, 'unpaid');
  assert.equal(first.challans.length, 1);
  const second = S.issueChallan(first.challans, s, MONTH, '2026-11-10');
  assert.equal(second.challans.length, 1); // same pupil, same month: no duplicate
  assert.equal(second.challan.id, first.challan.id);
  const otherMonth = S.issueChallan(first.challans, s, '2026-12', '2026-12-10');
  assert.equal(otherMonth.challans.length, 2);
});

test('month collection, outstanding and unpaid count use paid status only', () => {
  const challans = [
    { studentId: 'SCH-1', month: MONTH, amount: 2500, status: 'paid', dueDate: '2026-11-10' },
    { studentId: 'SCH-2', month: MONTH, amount: 3500, status: 'paid', dueDate: '2026-11-10' },
    { studentId: 'SCH-3', month: MONTH, amount: 4500, status: 'unpaid', dueDate: '2026-11-10' },
    { studentId: 'SCH-4', month: '2026-10', amount: 5500, status: 'paid', dueDate: '2026-10-10' },
  ];
  assert.equal(S.monthCollection(challans, MONTH), 6000);
  assert.equal(S.monthOutstanding(challans, MONTH), 4500);
  assert.equal(S.monthUnpaidCount(challans, MONTH), 1);
  assert.equal(S.monthCollection(challans, '2026-10'), 5500);
  assert.equal(S.monthCollection([], MONTH), 0);
});

test('seed state: 48 pupils, 8 per class, 8 teachers, 48 challans per month', () => {
  const st = S.seedState();
  assert.equal(st.students.length, 48);
  assert.equal(S.CLASSES.length, 6);
  assert.equal(S.TEACHERS.length, 8);
  S.CLASSES.forEach((c) => assert.equal(S.studentsInClass(st.students, c.id).length, 8));
  assert.equal(st.challans.length, 96); // November + December
  assert.equal(S.monthChallans(st.challans, MONTH).length, 48);
  assert.equal(S.monthChallans(st.challans, S.CHALLAN_MONTH_DEC).length, 48);
  assert.ok(st.challans.every((c) => c.amount === S.feeForClass(S.studentById(st.students, c.studentId).classId)));
  const paid = S.monthChallans(st.challans, MONTH).filter((c) => c.status === 'paid');
  assert.equal(paid.length, 36);
  assert.ok(paid.every((c) => c.paidDate && c.method));
  assert.equal(S.monthUnpaidCount(st.challans, MONTH), 12);
});

test('seed fees: Rs 132,000 collected in November, Rs 44,000 outstanding', () => {
  const st = S.seedState();
  assert.equal(S.monthCollection(st.challans, MONTH), 132000);
  assert.equal(S.monthOutstanding(st.challans, MONTH), 44000);
  /* Six paid challans per class in November: 6 x (2,500 + 2,500 + 3,500 + 3,500
     + 4,500 + 5,500) = 6 x 22,000. */
  S.CLASSES.forEach((c) => {
    const mine = S.monthChallans(st.challans, MONTH)
      .filter((ch) => S.studentById(st.students, ch.studentId).classId === c.id);
    assert.equal(mine.filter((ch) => ch.status === 'paid').length, 6);
    assert.equal(mine.filter((ch) => ch.status !== 'paid').length, 2);
  });
});

test('seed fees: December has just begun — 12 paid early, 36 unpaid', () => {
  const st = S.seedState();
  const dec = S.CHALLAN_MONTH_DEC;
  assert.equal(S.monthCollection(st.challans, dec), 44000);
  assert.equal(S.monthOutstanding(st.challans, dec), 132000);
  assert.equal(S.monthUnpaidCount(st.challans, dec), 36);
  const paid = S.monthChallans(st.challans, dec).filter((c) => c.status === 'paid');
  assert.equal(paid.length, 12);
  assert.ok(paid.every((c) => c.dueDate === S.CHALLAN_DUE_DEC && c.paidDate && c.paidDate < '2026-12-04'));
  S.CLASSES.forEach((c) => {
    const mine = S.monthChallans(st.challans, dec)
      .filter((ch) => S.studentById(st.students, ch.studentId).classId === c.id);
    assert.equal(mine.filter((ch) => ch.status === 'paid').length, 2);
    assert.equal(mine.filter((ch) => ch.status !== 'paid').length, 6);
  });
});

test('fee levels name the classes the school actually runs', () => {
  assert.equal(S.feeByLevel('primary').range, 'Class 1 & Class 5');
  assert.equal(S.feeByLevel('middle').range, 'Class 6-A');
  assert.equal(S.feeByLevel('matric').range, 'Class 10');
});

test('classByName finds a class by name or id, case-insensitively', () => {
  assert.equal(S.classByName('Class 1').id, 'c1');
  assert.equal(S.classByName('class 10').id, 'c10');
  assert.equal(S.classByName('  Playgroup ').id, 'playgroup');
  assert.equal(S.classByName('c6a').id, 'c6a');
  assert.equal(S.classByName('Class 6-A').id, 'c6a');
  assert.equal(S.classByName('Class 2'), null); // the school runs no Class 2
  assert.equal(S.classByName(''), null);
  assert.equal(S.classByName(null), null);
});

test('parseEnrolParam resolves the landing enrol links to a class id', () => {
  assert.equal(S.parseEnrolParam('?enrol=Class%201'), 'c1');
  assert.equal(S.parseEnrolParam('enrol=Class 10'), 'c10');
  assert.equal(S.parseEnrolParam('?enrol=c6a'), 'c6a');
  assert.equal(S.parseEnrolParam('?enrol=Playgroup'), 'playgroup');
  assert.equal(S.parseEnrolParam('?enrol=Class%202'), null); // no such class
  assert.equal(S.parseEnrolParam('?level=primary'), null); // level is not enrol
  assert.equal(S.parseEnrolParam(''), null);
  assert.equal(S.parseEnrolParam('?enrol=%'), null); // malformed encoding: no crash
});

test('classesSummary lists all six real classes with live pupil counts', () => {
  const st = S.seedState();
  const rows = S.classesSummary(st.students);
  assert.deepEqual(rows.map((r) => r.name),
    ['Playgroup', 'KG', 'Class 1', 'Class 5', 'Class 6-A', 'Class 10']);
  rows.forEach((r) => {
    assert.equal(r.pupils, 8);
    assert.equal(r.fee, S.feeForClass(r.id));
  });
  assert.equal(rows[0].teacherName, 'Ayesha Khan');
  assert.equal(rows[0].room, 'Room 1');
  assert.equal(rows[5].teacherName, 'Ahmed Raza');
  assert.equal(rows[5].levelName, 'Matric');
  /* A new enrolment moves the count for that class only. */
  const res = S.enrolStudent(st.students, { name: 'Extra', guardian: 'G', phone: '1', classId: 'c1' }, TODAY);
  const after = S.classesSummary(res.students);
  assert.equal(after[2].pupils, 9);
  assert.equal(after[0].pupils, 8);
});

test('seed attendance: 144 records, 120 present, 6 absent, 18 on leave', () => {
  const st = S.seedState();
  /* Latest school day in the seed, not the calendar day: the school
     runs Monday to Saturday, so on a Sunday there is no register. */
  const today = S.lastSchoolDays(1)[0];
  const days = S.lastSchoolDays(3, today);
  assert.equal(st.attendance.length, 144);
  const s = S.attendanceSummary(st.attendance);
  assert.equal(s.present, 120);
  assert.equal(s.absent, 6);
  assert.equal(s.leave, 18);
  assert.equal(s.pct, 83.3);
  /* Each class has 8 pupils on each of the 3 school days. */
  S.CLASSES.forEach((c) => {
    assert.equal(S.classAttendance(st.attendance, c.id, days).total, 24);
    assert.equal(S.classAttendance(st.attendance, c.id, days).pct, 83.3);
  });
  /* Latest school day: 36 present of 48 across all six classes. */
  const todays = S.attendanceSummary(st.attendance.filter((r) => r.date === today));
  assert.equal(todays.total, 48);
  assert.equal(todays.present, 36);
  assert.equal(todays.absent, 6);
  assert.equal(todays.leave, 6);
  /* The Attendance tab opens on the first class, Playgroup — it must
     have a marked register and a week figure, not "No register taken
     yet" and 0 present of 0. That is what the hero's 83.3% shows. */
  const first = S.CLASSES[0].id;
  assert.equal(S.classAttendance(st.attendance, first, days).present, 20);
  assert.equal(S.classAttendance(st.attendance, first, days).pct, 83.3);
});

test('formatRs uses Pakistani grouping', () => {
  assert.equal(S.formatRs(2500), 'Rs 2,500');
  assert.equal(S.formatRs(132000), 'Rs 132,000');
  assert.equal(S.formatRs(0), 'Rs 0');
});

test('feesCsv lists every November challan', () => {
  const st = S.seedState();
  const csv = S.feesCsv(st.challans, st.students, MONTH);
  const lines = csv.split('\n');
  assert.equal(lines.length, 49); // header + 48 challans
  assert.ok(lines[0].startsWith('Challan,Student ID,Student,Class'));
  assert.ok(csv.includes('SCH-1001'));
  assert.ok(csv.includes('paid'));
  assert.ok(csv.includes('unpaid'));
});

test('attendanceCsv lists the register for one class over three days', () => {
  const st = S.seedState();
  const today = S.todayStr();
  const days = S.lastSchoolDays(3, today);
  const csv = S.attendanceCsv(st.attendance, st.students, 'c1', days);
  const lines = csv.split('\n');
  assert.equal(lines.length, 25); // header + 24 records
  assert.ok(lines[0].startsWith('Date,Class,Student ID,Student,Status'));
  assert.ok(csv.includes('Class 1'));
  assert.equal(S.attendanceCsv([], [], 'c1', days).split('\n').length, 1);
});

/* The landing page shows these numbers as stats, so they are pinned
   here: if the seed changes, the page must change with it. */
test('landing stats come from the seed data, not thin air', () => {
  const st = S.seedState();
  assert.equal(st.students.length, 48);
  assert.equal(S.CLASSES.length, 6);
  assert.equal(S.TEACHERS.length, 8);
  assert.equal(S.attendanceSummary(st.attendance).pct, 83.3);
  assert.equal(S.monthCollection(st.challans, MONTH), 132000);
  assert.equal(S.monthUnpaidCount(st.challans, MONTH), 12);
  assert.deepEqual(S.FEE_LEVELS.map((l) => l.fee), [2500, 3500, 4500, 5500]);
  assert.equal(S.TEACHERS.reduce((n, t) => n + t.years, 0), 63);
});

/* The hero lines said "Loading today's register…" and "Loading
   November's fees…" — with JS off they never resolved, and November
   was the wrong month. Both now carry the seeded figures in the HTML,
   and the next student ID is filled live from the roll. */
test('hero lines carry real figures in the HTML before JS', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  const landing = fs.readFileSync(__dirname + '/../js/landing.js', 'utf8');
  assert.ok(!html.includes('Loading'), 'landing still has a Loading line');
  assert.ok(!html.includes('November'), 'landing still names the wrong month');
  assert.ok(/id="today-line">\d+ of 48 pupils present today/.test(html), 'today line has no register figures');
  const month = S.monthLabel(S.todayStr().slice(0, 7));
  assert.ok(html.includes('in ' + month + ' fees collected'), 'fees line does not name the current month');
  assert.ok(html.includes('<span id="next-id">SCH-1049</span>'), 'next student ID has no live span');
  assert.ok(landing.includes("getElementById('next-id')"), 'landing does not fill the next ID');
  assert.ok(landing.includes('nextStudentId(state.students)'), 'next ID does not come from the roll');
});

/* The How-it-works band, the finale and the footer were all dark
   green in a row — one long dark slab at the bottom of the page.
   The finale is light now, so the bottom alternates dark / light /
   dark. */
test('landing bottom alternates dark band, light finale, dark footer', () => {
  const fs = require('node:fs');
  const css = fs.readFileSync(__dirname + '/../css/main.css', 'utf8');
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  assert.ok(/\.finale \{[^}]*background: var\(--surface\)/.test(css), 'finale is not on the light surface');
  assert.ok(!css.includes('.dark-band + .finale'), 'finale still has the joined-slab padding trim');
  assert.ok(/\.dark-band \{[^}]*background: var\(--dark\)/.test(css), 'how-it-works band is not dark any more');
  assert.ok(/footer \{[^}]*background: var\(--dark\)/.test(css), 'footer is not dark any more');
  const order = [html.indexOf('id="how"'), html.indexOf('class="finale"'), html.indexOf('<footer>')];
  assert.ok(order[0] > -1 && order[0] < order[1] && order[1] < order[2], 'landing bottom is not band, finale, footer in order');
});

/* Tap targets were ~28px in the app and the nav row overflowed at
   360px. In-app buttons are 40px or taller now, and the nav fits a
   360px screen with the shorter "School app" pill. This is a
   code-inspection check only — it was not verified on a real phone. */
test('in-app buttons are at least 40px tall and the nav fits 360px', () => {
  const fs = require('node:fs');
  const css = fs.readFileSync(__dirname + '/../css/main.css', 'utf8');
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  const rule = (sel) => {
    const i = css.indexOf('\n' + sel + ' {');
    assert.ok(i > -1, sel + ' rule not found');
    return css.slice(i, css.indexOf('}', i));
  };
  for (const sel of ['.mini-btn', '.att-btn', '.tab']) {
    assert.ok(rule(sel).includes('min-height: 40px'), sel + ' has no 40px minimum height');
  }
  assert.ok(html.includes('>School app</a>'), 'nav pill still says Open the school app');
  assert.ok(css.includes('.brand-logo { width: 32px; height: 32px; }'), 'brand logo does not shrink on phones');
  assert.ok(css.includes('.nav-links a.btn-sm { padding: 8px 12px; }'), 'nav pill does not tighten on phones');
});
