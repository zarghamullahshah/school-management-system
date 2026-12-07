/* The Scholars School — shared data layer
   Used by the landing page and the school app: one store, so a pupil
   enrolled in the app shows up on the class roster, in the fee
   challans and in the attendance register at once.

   Storage: localStorage on this device (key scholars-v1).
   Fee, attendance and challan logic is pure and unit tested
   (test/logic.test.js). */

'use strict';

/* ================= Fee levels ================= */

var FEE_LEVELS = [
  { id: 'early', name: 'Early Years', range: 'Playgroup – KG', fee: 2500,
    blurb: 'Playgroup and KG: learning through play, phonics and numbers.' },
  { id: 'primary', name: 'Primary', range: 'Class 1 & Class 5', fee: 3500,
    blurb: 'Class 1 and Class 5: English, Urdu, maths and science, every day.' },
  { id: 'middle', name: 'Middle', range: 'Class 6-A', fee: 4500,
    blurb: 'Class 6-A: subject teachers, weekly tests, spoken English.' },
  { id: 'matric', name: 'Matric', range: 'Class 10', fee: 5500,
    blurb: 'Class 10: board exam preparation, past papers, revision.' }
];

function feeByLevel(id) {
  return FEE_LEVELS.find(function (l) { return l.id === id; }) || null;
}

/* ================= Classes ================= */

var CLASSES = [
  { id: 'playgroup', name: 'Playgroup', levelId: 'early', room: 'Room 1', teacherId: 't-ayesha',
    photo: 'assets/class-playgroup.jpg',
    desc: 'Songs, stories and first letters — the gentle start to school.' },
  { id: 'kg', name: 'KG', levelId: 'early', room: 'Room 2', teacherId: 't-fatima',
    photo: 'assets/class-playgroup.jpg',
    desc: 'Phonics, numbers to 100 and writing every day, with play built in.' },
  { id: 'c1', name: 'Class 1', levelId: 'primary', room: 'Room 3', teacherId: 't-rabia',
    photo: 'assets/class-primary.jpg',
    desc: 'Reading, Urdu and maths — the first proper school year.' },
  { id: 'c5', name: 'Class 5', levelId: 'primary', room: 'Room 5', teacherId: 't-bilal',
    photo: 'assets/class-primary.jpg',
    desc: 'Fifth class: strong maths, science and English before middle school.' },
  { id: 'c6a', name: 'Class 6-A', levelId: 'middle', room: 'Room 8', teacherId: 't-maryam',
    photo: 'assets/class-middle.jpg',
    desc: 'Subject teachers, weekly tests and the first science practicals.' },
  { id: 'c10', name: 'Class 10', levelId: 'matric', room: 'Room 12', teacherId: 't-ahmed',
    photo: 'assets/class-middle.jpg',
    desc: 'Matric year: board exam preparation, past papers and revision.' }
];

function classById(id) {
  return CLASSES.find(function (c) { return c.id === id; }) || null;
}

/* Find a class by its name ('Class 1', 'class 10') or its id
   ('c1'), ignoring case and extra spaces. Null when nothing
   matches — a bad link never preselects the wrong class. */
function classByName(value) {
  var needle = String(value || '').trim().toLowerCase();
  if (!needle) return null;
  return CLASSES.find(function (c) {
    return c.id.toLowerCase() === needle || c.name.toLowerCase() === needle;
  }) || null;
}

/* 'app.html?enrol=Class%201' -> 'c1'. Reads the enrol query
   parameter out of a query string and resolves it to a class id;
   null when the parameter is missing or names no class. Pure, so
   the landing's enrol links are covered by tests, not by clicking. */
function parseEnrolParam(search) {
  var q = String(search || '').replace(/^\?/, '');
  var found = null;
  q.split('&').forEach(function (pair) {
    var kv = pair.split('=');
    if (kv[0] === 'enrol' && found === null) {
      found = kv.slice(1).join('=');
    }
  });
  if (found == null) return null;
  try {
    var cls = classByName(decodeURIComponent(found.replace(/\+/g, ' ')));
    return cls ? cls.id : null;
  } catch (e) {
    return null;
  }
}

/* One row per class, in class order: the class, its room and class
   teacher, the monthly fee and how many pupils are on roll. The
   Classes tab renders from this, so the counts can never drift
   from the store. */
function classesSummary(students) {
  return CLASSES.map(function (c) {
    var teacher = teacherById(c.teacherId);
    var level = feeByLevel(c.levelId);
    return {
      id: c.id, name: c.name, room: c.room, photo: c.photo, desc: c.desc,
      levelId: c.levelId, levelName: level ? level.name : '',
      teacherId: c.teacherId, teacherName: teacher ? teacher.name : '',
      fee: feeForClass(c.id),
      pupils: studentsInClass(students, c.id).length
    };
  });
}

function feeForClass(classId) {
  var cls = classById(classId);
  if (!cls) return null;
  var level = feeByLevel(cls.levelId);
  return level ? level.fee : null;
}

/* ================= Teachers ================= */

var TEACHERS = [
  { id: 't-ayesha', name: 'Ayesha Khan', role: 'Class teacher, Playgroup',
    subjects: 'Early years · phonics · numbers', years: 9,
    classIds: ['playgroup'] },
  { id: 't-fatima', name: 'Fatima Zahra', role: 'Class teacher, KG',
    subjects: 'Early years · Urdu · rhymes', years: 7, classIds: ['kg'] },
  { id: 't-rabia', name: 'Rabia Anwar', role: 'Class teacher, Class 1',
    subjects: 'English · Urdu', years: 6, classIds: ['c1'] },
  { id: 't-bilal', name: 'Bilal Ahmed', role: 'Mathematics, Class 5',
    subjects: 'Mathematics', years: 8, classIds: ['c5'] },
  { id: 't-usman', name: 'Usman Tariq', role: 'Science, Class 5',
    subjects: 'General science', years: 5, classIds: ['c5'] },
  { id: 't-maryam', name: 'Maryam Nawaz', role: 'English, Class 6-A',
    subjects: 'English', years: 10, classIds: ['c6a'] },
  { id: 't-hassan', name: 'Hassan Raza', role: 'Mathematics, Class 6-A',
    subjects: 'Mathematics', years: 7, classIds: ['c6a'] },
  { id: 't-ahmed', name: 'Ahmed Raza', role: 'Physics, Class 10',
    subjects: 'Physics · mathematics', years: 11, classIds: ['c10'] }
];

function teacherById(id) {
  return TEACHERS.find(function (t) { return t.id === id; }) || null;
}

function classesOfTeacher(teacherId) {
  var t = teacherById(teacherId);
  if (!t) return [];
  return t.classIds.map(classById).filter(Boolean);
}

/* ================= Dates ================= */

function parseDate(s) { return new Date(s + 'T00:00:00'); }

function fmtDate(d) {
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function todayStr() {
  return fmtDate(new Date());
}

function addDaysStr(dateStr, n) {
  var d = parseDate(dateStr);
  d.setDate(d.getDate() + n);
  return fmtDate(d);
}

/* Whole days from a to b (negative when b is before a). */
function daysBetween(a, b) {
  return Math.round((parseDate(b) - parseDate(a)) / 86400000);
}

/* The last n school days up to and including today. The school runs
   Monday to Saturday; Sundays are skipped. */
function lastSchoolDays(n, today) {
  var day = today || todayStr();
  var out = [];
  var d = parseDate(day);
  while (out.length < n) {
    if (d.getDay() !== 0) out.push(fmtDate(d));
    d.setDate(d.getDate() - 1);
  }
  return out;
}

function formatRs(n) { return 'Rs ' + Number(n).toLocaleString('en-PK'); }

/* ================= Students (pure logic, unit-tested) ================= */

function studentById(students, id) {
  return students.find(function (s) { return s.id === id; }) || null;
}

function studentsInClass(students, classId) {
  return students.filter(function (s) { return s.classId === classId; });
}

function nextStudentId(students) {
  var max = 1000;
  students.forEach(function (s) {
    var n = parseInt(String(s.id).replace('SCH-', ''), 10);
    if (isFinite(n) && n > max) max = n;
  });
  return 'SCH-' + (max + 1);
}

/* Enrol a pupil. Admission date is today; the fee plan follows the
   class. Returns { students, student } — the original array is
   untouched. A bad class id enrols nobody. */
function enrolStudent(students, input, today) {
  var day = today || todayStr();
  var cls = classById(input.classId);
  if (!cls) return { students: students.slice(), student: null };
  var student = {
    id: nextStudentId(students),
    name: String(input.name || '').trim(),
    guardian: String(input.guardian || '').trim(),
    phone: String(input.phone || '').trim(),
    classId: cls.id,
    admittedDate: day
  };
  return { students: students.concat([student]), student: student };
}

function removeStudent(students, id) {
  return students.filter(function (s) { return s.id !== id; });
}

/* Case-insensitive search over name, student ID, guardian and phone. */
function searchStudents(students, q) {
  var needle = String(q || '').trim().toLowerCase();
  if (!needle) return students.slice();
  return students.filter(function (s) {
    return s.name.toLowerCase().indexOf(needle) !== -1 ||
      s.id.toLowerCase().indexOf(needle) !== -1 ||
      s.guardian.toLowerCase().indexOf(needle) !== -1 ||
      s.phone.indexOf(needle) !== -1;
  });
}

/* ================= Attendance ================= */

var ATTENDANCE_STATUSES = ['present', 'absent', 'leave'];

/* One record per pupil per date; marking again replaces the status.
   Returns { records, record }. */
function markAttendance(records, studentId, classId, date, status) {
  if (ATTENDANCE_STATUSES.indexOf(status) === -1) {
    return { records: records.slice(), record: null };
  }
  var found = null;
  var next = records.map(function (r) {
    if (r.studentId === studentId && r.date === date) {
      found = Object.assign({}, r, { status: status });
      return found;
    }
    return r;
  });
  if (!found) {
    found = {
      id: 'at-' + studentId + '-' + date,
      studentId: studentId, classId: classId, date: date, status: status
    };
    next = next.concat([found]);
  }
  return { records: next, record: found };
}

function attendanceFor(records, classId, date) {
  return records.filter(function (r) {
    return r.classId === classId && r.date === date;
  });
}

/* { present, absent, leave, total, pct } over a list of records.
   pct is present as a share of all records, to one decimal place;
   null when there are no records at all. */
function attendanceSummary(records) {
  var s = { present: 0, absent: 0, leave: 0, total: records.length, pct: null };
  records.forEach(function (r) {
    if (r.status === 'present') s.present++;
    else if (r.status === 'absent') s.absent++;
    else if (r.status === 'leave') s.leave++;
  });
  if (s.total > 0) s.pct = Math.round((s.present / s.total) * 1000) / 10;
  return s;
}

function classAttendance(records, classId, dates) {
  var list = records.filter(function (r) {
    return r.classId === classId && (!dates || dates.indexOf(r.date) !== -1);
  });
  return attendanceSummary(list);
}

/* The register for one date, counted against the roll — not against
   the pupils who happen to be marked. { present, absent, leave,
   marked, total, pct }: total is the pupils passed in (a class of 8,
   or all 48 on roll), marked is how many of them have a record for
   that date, and pct is present as a share of the roll, to one
   decimal place (null when the roll is empty). A class that has not
   taken the register yet reads 0 marked of 8 — never 0 of 0 — and
   the whole-school headline reads present of 48. */
function registerSummary(records, pupils, date) {
  var ids = {};
  pupils.forEach(function (s) { ids[s.id] = true; });
  var s = { present: 0, absent: 0, leave: 0, marked: 0, total: pupils.length, pct: null };
  records.forEach(function (r) {
    if (r.date !== date || !ids[r.studentId]) return;
    s.marked++;
    if (r.status === 'present') s.present++;
    else if (r.status === 'absent') s.absent++;
    else if (r.status === 'leave') s.leave++;
  });
  if (s.total > 0) s.pct = Math.round((s.present / s.total) * 1000) / 10;
  return s;
}

var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

/* '2026-12' -> 'December 2026'. Unknown shapes come back unchanged. */
function monthLabel(month) {
  var parts = String(month || '').split('-');
  var y = parseInt(parts[0], 10), m = parseInt(parts[1], 10);
  if (!y || !m || m < 1 || m > 12) return month;
  return MONTH_NAMES[m - 1] + ' ' + y;
}

/* ================= Fee challans ================= */

var PAYMENT_METHODS = ['cash', 'JazzCash', 'bank transfer'];
var CHALLAN_MONTH = '2026-11'; /* the seeded fee month */
var CHALLAN_DUE = '2026-11-10';
var CHALLAN_MONTH_DEC = '2026-12'; /* the current month, seeded below */
var CHALLAN_DUE_DEC = '2026-12-10';

function challanFor(challans, studentId, month) {
  return challans.find(function (c) {
    return c.studentId === studentId && c.month === month;
  }) || null;
}

/* Issue one challan for a pupil for a month. A second issue for the
   same pupil and month returns the challan already there. */
function issueChallan(challans, student, month, dueDate) {
  var existing = challanFor(challans, student.id, month);
  if (existing) return { challans: challans.slice(), challan: existing };
  var challan = {
    id: 'ch-' + student.id + '-' + month,
    studentId: student.id, month: month,
    amount: feeForClass(student.classId),
    dueDate: dueDate || (month + '-10'),
    status: 'unpaid', paidDate: null, method: null
  };
  return { challans: challans.concat([challan]), challan: challan };
}

function issueChallansForMonth(challans, students, month, dueDate) {
  var next = challans.slice();
  students.forEach(function (s) {
    var res = issueChallan(next, s, month, dueDate);
    next = res.challans;
  });
  return next;
}

/* 'paid' | 'overdue' (unpaid and past the due date) | 'unpaid'. */
function challanStatus(challan, today) {
  if (challan.status === 'paid') return 'paid';
  var day = today || todayStr();
  if (day > challan.dueDate) return 'overdue';
  return 'unpaid';
}

/* Mark a challan paid. Returns { challans, ok }. Paying a challan
   that is already paid changes nothing. */
function markPaid(challans, id, method, date) {
  var ok = false;
  var next = challans.map(function (c) {
    if (c.id !== id || c.status === 'paid') return c;
    ok = true;
    return Object.assign({}, c, {
      status: 'paid', method: method || 'cash', paidDate: date || todayStr()
    });
  });
  return { challans: next, ok: ok };
}

function monthChallans(challans, month) {
  return challans.filter(function (c) { return c.month === month; });
}

/* Fees actually collected in a month: the paid challans only. */
function monthCollection(challans, month) {
  return monthChallans(challans, month)
    .filter(function (c) { return c.status === 'paid'; })
    .reduce(function (s, c) { return s + (c.amount || 0); }, 0);
}

function monthOutstanding(challans, month) {
  return monthChallans(challans, month)
    .filter(function (c) { return c.status !== 'paid'; })
    .reduce(function (s, c) { return s + (c.amount || 0); }, 0);
}

function monthUnpaidCount(challans, month) {
  return monthChallans(challans, month)
    .filter(function (c) { return c.status !== 'paid'; }).length;
}

/* ================= CSV export ================= */

function csvCell(v) {
  var s = String(v == null ? '' : v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function feesCsv(challans, students, month) {
  var lines = [['Challan', 'Student ID', 'Student', 'Class', 'Amount (Rs)', 'Due date', 'Status', 'Method', 'Paid date']];
  monthChallans(challans, month).forEach(function (c) {
    var s = studentById(students, c.studentId);
    var cls = s ? classById(s.classId) : null;
    lines.push([c.id, c.studentId, s ? s.name : c.studentId,
      cls ? cls.name : '', c.amount, c.dueDate, c.status,
      c.method || '', c.paidDate || '']);
  });
  return lines.map(function (row) { return row.map(csvCell).join(','); }).join('\n');
}

function attendanceCsv(records, students, classId, dates) {
  var lines = [['Date', 'Class', 'Student ID', 'Student', 'Status']];
  records
    .filter(function (r) {
      return r.classId === classId && (!dates || dates.indexOf(r.date) !== -1);
    })
    .slice().sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.studentId < b.studentId ? -1 : 1);
    })
    .forEach(function (r) {
      var s = studentById(students, r.studentId);
      var cls = classById(r.classId);
      lines.push([r.date, cls ? cls.name : r.classId, r.studentId,
        s ? s.name : r.studentId, r.status]);
    });
  return lines.map(function (row) { return row.map(csvCell).join(','); }).join('\n');
}

/* ================= State ================= */

var STORE_KEY = 'scholars-v1';

/* 48 pupils, 8 in each of the 6 classes. [name, guardian, classId,
   days since admission] — admissions are spread over the last year.
   Phones are generated as 0321-5550100 + index. */
var SEED_STUDENTS = [
  ['Ayan Ali', 'Imran Ali', 'playgroup', 320],
  ['Zainab Fatima', 'Muhammad Asif', 'playgroup', 314],
  ['Abbas Raza', 'Raza Hussain', 'playgroup', 308],
  ['Hiba Tariq', 'Tariq Mehmood', 'playgroup', 302],
  ['Umar Hayat', 'Hayat Khan', 'playgroup', 296],
  ['Noor Siddiqui', 'Ahmed Siddiqui', 'playgroup', 290],
  ['Ali Hamza', 'Hamza Sheikh', 'playgroup', 284],
  ['Mahnoor Asif', 'Asif Javed', 'playgroup', 278],
  ['Daniyal Ahmed', 'Khalid Mehmood', 'kg', 272],
  ['Sana Malik', 'Naveed Malik', 'kg', 266],
  ['Hamza Yousuf', 'Yousuf Raza', 'kg', 260],
  ['Laiba Khan', 'Shahid Khan', 'kg', 254],
  ['Arslan Butt', 'Rafique Butt', 'kg', 248],
  ['Kiran Akhtar', 'Akhtar Hussain', 'kg', 242],
  ['Talha Javed', 'Javed Iqbal', 'kg', 236],
  ['Iqra Batool', 'Muhammad Akhtar', 'kg', 230],
  ['Fahad Mirza', 'Mirza Saleem', 'c1', 224],
  ['Nimra Saleem', 'Saleem Akhtar', 'c1', 218],
  ['Saad Rafique', 'Rafique Ahmed', 'c1', 212],
  ['Farah Naz', 'Nazir Ahmed', 'c1', 206],
  ['Waqar Younis', 'Younis Khan', 'c1', 200],
  ['Sajal Hussain', 'Hussain Ahmed', 'c1', 194],
  ['Imran Sheikh', 'Sheikh Rashid', 'c1', 188],
  ['Hina Tariq', 'Tariq Aziz', 'c1', 182],
  ['Awais Raza', 'Raza Ali', 'c5', 176],
  ['Zain Malik', 'Malik Aslam', 'c5', 170],
  ['Amina Khalid', 'Khalid Mehmood', 'c5', 164],
  ['Shahid Mehmood', 'Mehmood Akhtar', 'c5', 158],
  ['Naveed Akhtar', 'Akhtar Ali', 'c5', 152],
  ['Saba Qureshi', 'Qureshi Ahmed', 'c5', 146],
  ['Danish Iqbal', 'Iqbal Hussain', 'c5', 140],
  ['Hira Shah', 'Shahid Mehmood', 'c5', 134],
  ['Ali Nawaz', 'Nawaz Ahmed', 'c6a', 128],
  ['Sana Iqbal', 'Iqbal Ahmed', 'c6a', 122],
  ['Hamza Ali', 'Ali Raza', 'c6a', 116],
  ['Ayesha Siddiqui', 'Siddiqui Ahmed', 'c6a', 110],
  ['Omar Farooq', 'Farooq Ahmed', 'c6a', 104],
  ['Zainab Qureshi', 'Qureshi Khan', 'c6a', 98],
  ['Bilal Aslam', 'Aslam Pervez', 'c6a', 92],
  ['Mahnoor Fatima', 'Muhammad Ashraf', 'c6a', 86],
  ['Ahmed Khan', 'Khan Muhammad', 'c10', 80],
  ['Hira Akhtar', 'Akhtar Javed', 'c10', 74],
  ['Danish Mehmood', 'Mehmood Khan', 'c10', 68],
  ['Areeba Siddiqui', 'Siddiqui Akhtar', 'c10', 62],
  ['Hassan Abbas', 'Abbas Ali', 'c10', 56],
  ['Fatima Noor', 'Noor Muhammad', 'c10', 50],
  ['Usman Ghani', 'Ghani Khan', 'c10', 44],
  ['Laiba Akhtar', 'Akhtar Rasool', 'c10', 38]
];

function seedState() {
  var today = todayStr();

  var students = SEED_STUDENTS.map(function (row, i) {
    return {
      id: 'SCH-' + (1001 + i),
      name: row[0], guardian: row[1],
      phone: '0321-5550' + (100 + i),
      classId: row[2],
      admittedDate: addDaysStr(today, -row[3])
    };
  });

  /* November 2026 challans: one per pupil, amount from the class
     fee plan. Pupils whose seed index is a multiple of 4 plus 3
     have not paid yet — 36 paid, 12 unpaid. Paid dates fall in the
     first nine days of November; methods rotate cash / JazzCash /
     bank transfer. */
  var challans = [];
  students.forEach(function (s, i) {
    var paid = (i % 4) !== 3;
    challans.push({
      id: 'ch-' + s.id + '-' + CHALLAN_MONTH,
      studentId: s.id, month: CHALLAN_MONTH,
      amount: feeForClass(s.classId),
      dueDate: CHALLAN_DUE,
      status: paid ? 'paid' : 'unpaid',
      paidDate: paid ? '2026-11-' + String(1 + (i % 9)).padStart(2, '0') : null,
      method: paid ? PAYMENT_METHODS[i % PAYMENT_METHODS.length] : null
    });
  });

  /* December 2026 challans: the month has just begun, so only the
     early payers have paid — pupils whose seed index is a multiple
     of 4, 12 paid on the 1st–3rd, 36 unpaid, due 10 December. */
  students.forEach(function (s, i) {
    var paidDec = (i % 4) === 0;
    challans.push({
      id: 'ch-' + s.id + '-' + CHALLAN_MONTH_DEC,
      studentId: s.id, month: CHALLAN_MONTH_DEC,
      amount: feeForClass(s.classId),
      dueDate: CHALLAN_DUE_DEC,
      status: paidDec ? 'paid' : 'unpaid',
      paidDate: paidDec ? '2026-12-' + String(1 + (i % 3)).padStart(2, '0') : null,
      method: paidDec ? PAYMENT_METHODS[i % PAYMENT_METHODS.length] : null
    });
  });

  /* Attendance for the last 3 school days, for every class. Pupil j
     on day d (0 = today) is absent when (j + d) % 10 === 0, on leave
     when (j + d) % 7 === 0, otherwise present. That is 120 present,
     6 absent and 18 on leave out of 144 records — 83.3% attendance,
     computed, never typed. Every class has a marked register, so the
     Attendance tab opens on Playgroup with real numbers instead of
     "No register taken yet". */
  var attendance = [];
  var days = lastSchoolDays(3, today);
  ['playgroup', 'kg', 'c1', 'c5', 'c6a', 'c10'].forEach(function (classId) {
    var pupils = studentsInClass(students, classId);
    days.forEach(function (date, d) {
      pupils.forEach(function (s, j) {
        var status = (j + d) % 10 === 0 ? 'absent'
          : (j + d) % 7 === 0 ? 'leave' : 'present';
        attendance.push({
          id: 'at-' + s.id + '-' + date,
          studentId: s.id, classId: classId, date: date, status: status
        });
      });
    });
  });

  return {
    students: students,
    challans: challans,
    attendance: attendance,
    settings: {
      name: 'The Scholars School', city: 'Sahiwal',
      area: 'College Road, Sahiwal',
      phone: '0321-5550142', open: '08:00', close: '14:30',
      session: '2026–27'
    }
  };
}

function loadState() {
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      var s = JSON.parse(raw);
      if (s && Array.isArray(s.students) && Array.isArray(s.challans) &&
          Array.isArray(s.attendance)) {
        if (!s.settings) s.settings = seedState().settings;
        return s;
      }
    }
  } catch (e) { /* fall through to seed */ }
  return seedState();
}

function saveState(state) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ }
}

/* Node export for the logic tests; harmless in the browser. */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    FEE_LEVELS: FEE_LEVELS, CLASSES: CLASSES, TEACHERS: TEACHERS,
    PAYMENT_METHODS: PAYMENT_METHODS, ATTENDANCE_STATUSES: ATTENDANCE_STATUSES,
    CHALLAN_MONTH: CHALLAN_MONTH, CHALLAN_DUE: CHALLAN_DUE,
    CHALLAN_MONTH_DEC: CHALLAN_MONTH_DEC, CHALLAN_DUE_DEC: CHALLAN_DUE_DEC, STORE_KEY: STORE_KEY,
    feeByLevel: feeByLevel, feeForClass: feeForClass,
    classById: classById, classByName: classByName,
    parseEnrolParam: parseEnrolParam, classesSummary: classesSummary,
    teacherById: teacherById, classesOfTeacher: classesOfTeacher,
    parseDate: parseDate, fmtDate: fmtDate, todayStr: todayStr,
    addDaysStr: addDaysStr, daysBetween: daysBetween,
    lastSchoolDays: lastSchoolDays, formatRs: formatRs,
    studentById: studentById, studentsInClass: studentsInClass,
    nextStudentId: nextStudentId, enrolStudent: enrolStudent,
    removeStudent: removeStudent, searchStudents: searchStudents,
    markAttendance: markAttendance, attendanceFor: attendanceFor,
    attendanceSummary: attendanceSummary, classAttendance: classAttendance,
    registerSummary: registerSummary, monthLabel: monthLabel,
    challanFor: challanFor, issueChallan: issueChallan,
    issueChallansForMonth: issueChallansForMonth,
    challanStatus: challanStatus, markPaid: markPaid,
    monthChallans: monthChallans, monthCollection: monthCollection,
    monthOutstanding: monthOutstanding, monthUnpaidCount: monthUnpaidCount,
    feesCsv: feesCsv, attendanceCsv: attendanceCsv,
    seedState: seedState, loadState: loadState, saveState: saveState
  };
}
