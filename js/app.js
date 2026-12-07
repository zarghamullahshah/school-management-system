/* The Scholars School — school app: admissions, attendance,
   fee challans and teachers. Everything saves to localStorage. */
'use strict';

(function () {
  var state = loadState();
  var today = todayStr();
  var thisMonth = today.slice(0, 7);

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function save() { saveState(state); }

  /* ---------- Tabs ---------- */

  var tabBtns = Array.prototype.slice.call(document.querySelectorAll('[data-tab]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[data-panel]'));
  function showTab(name) {
    tabBtns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === name); });
    panels.forEach(function (p) {
      p.style.display = p.getAttribute('data-panel') === name ? '' : 'none';
    });
  }
  tabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { showTab(btn.getAttribute('data-tab')); });
  });

  /* Deep links from the landing page: app.html?tab=teachers opens
     that tab; app.html?enrol=Class%201 preselects that class in the
     Admit form; app.html?level=primary preselects the first class of
     that fee level. */
  var params = new URLSearchParams(window.location.search || '');
  var tabParam = params.get('tab');
  if (tabParam && tabBtns.some(function (b) { return b.getAttribute('data-tab') === tabParam; })) {
    showTab(tabParam);
  }

  /* ---------- KPIs ---------- */

  function renderKpis() {
    document.getElementById('k-students').textContent = state.students.length;
    /* Present today, counted against the whole roll — not against
       the pupils who happen to be marked. */
    var day = registerSummary(state.attendance, state.students, today);
    document.getElementById('k-today').textContent =
      day.marked ? day.present + ' of ' + day.total : '—';
    document.getElementById('k-collection').textContent =
      formatRs(monthCollection(state.challans, thisMonth));
    document.getElementById('k-unpaid').textContent =
      monthUnpaidCount(state.challans, thisMonth);
    document.getElementById('k-collection-label').textContent =
      'fees collected, ' + monthLabel(thisMonth);
    document.getElementById('k-unpaid-label').textContent =
      'challans unpaid, ' + monthLabel(thisMonth);
    document.getElementById('app-date').textContent = today;
  }

  /* ---------- Students ---------- */

  /* Pager shared by the Students and Fees tables: 15 rows a page.
     It slices the already-filtered list, so search and filters keep
     working across pages — page 2 of a search is the search's page 2. */
  var PAGE_SIZE = 15;
  function paginate(list, page) {
    var total = list.length;
    var pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    page = Math.min(Math.max(1, page || 1), pages);
    var from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    var to = Math.min(page * PAGE_SIZE, total);
    return {
      rows: total === 0 ? [] : list.slice(from - 1, to),
      page: page, pages: pages, total: total, from: from, to: to
    };
  }
  function renderPager(id, paged, noun, go) {
    var el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = '<span class="muted small">Showing ' + paged.from + '–' + paged.to + ' of ' + paged.total +
      ' ' + noun + ' · Page ' + paged.page + ' of ' + paged.pages + '</span>' +
      '<span><button type="button" class="mini-btn" data-page="prev"' + (paged.page <= 1 ? ' disabled' : '') +
      '>← Previous</button> <button type="button" class="mini-btn" data-page="next"' +
      (paged.page >= paged.pages ? ' disabled' : '') + '>Next →</button></span>';
    el.querySelector('[data-page="prev"]').addEventListener('click', function () { go(paged.page - 1); });
    el.querySelector('[data-page="next"]').addEventListener('click', function () { go(paged.page + 1); });
  }

  var studentSearch = document.getElementById('student-search');
  var classFilter = document.getElementById('class-filter');
  var teacherFilter = document.getElementById('teacher-filter');
  var studentPage = 1;

  function fillClassSelects() {
    var opts = CLASSES.map(function (c) {
      return '<option value="' + c.id + '">' + esc(c.name) + ' — ' +
        formatRs(feeForClass(c.id)) + ' / mo</option>';
    }).join('');
    document.getElementById('new-class').innerHTML = opts;
    document.getElementById('att-class').innerHTML = CLASSES.map(function (c) {
      return '<option value="' + c.id + '">' + esc(c.name) + '</option>';
    }).join('');
    classFilter.innerHTML = '<option value="">All classes</option>' +
      CLASSES.map(function (c) {
        return '<option value="' + c.id + '">' + esc(c.name) + '</option>';
      }).join('');
    teacherFilter.innerHTML = '<option value="">All classes</option>' +
      TEACHERS.map(function (t) {
        return '<option value="' + t.id + '">' + esc(t.name) + ' — ' +
          esc(classesOfTeacher(t.id).map(function (c) { return c.name; }).join(', ')) + '</option>';
      }).join('');
  }

  function renderStudents() {
    var list = searchStudents(state.students, studentSearch.value);
    if (classFilter.value) {
      list = list.filter(function (s) { return s.classId === classFilter.value; });
    }
    var t = teacherById(teacherFilter.value);
    if (t) {
      var ids = t.classIds;
      list = list.filter(function (s) { return ids.indexOf(s.classId) !== -1; });
    }
    var paged = paginate(list, studentPage);
    studentPage = paged.page;
    var body = document.getElementById('students-body');
    body.innerHTML = paged.rows.length ? paged.rows.map(function (s) {
      var cls = classById(s.classId);
      return '<tr><td><b>' + s.id + '</b></td><td>' + esc(s.name) + '</td><td>' + esc(s.guardian) +
        '</td><td>' + esc(s.phone) + '</td><td>' + (cls ? esc(cls.name) : s.classId) +
        '</td><td>' + formatRs(feeForClass(s.classId)) + '</td><td>' + s.admittedDate +
        '</td><td><button type="button" class="mini-btn" data-del="' + s.id + '">Remove</button></td></tr>';
    }).join('') : '<tr><td colspan="8" class="muted">No pupils match that search.</td></tr>';

    renderPager('students-pager', paged, 'pupils', function (p) { studentPage = p; renderStudents(); });

    body.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-del');
        var s = studentById(state.students, id);
        if (!s) return;
        if (!window.confirm('Remove ' + s.name + ' (' + id + ')? Their challans and register entries go too.')) return;
        state.students = removeStudent(state.students, id);
        state.challans = state.challans.filter(function (c) { return c.studentId !== id; });
        state.attendance = state.attendance.filter(function (r) { return r.studentId !== id; });
        save();
        render();
        showToast(s.name + ' removed.');
      });
    });
  }

  studentSearch.addEventListener('input', function () { studentPage = 1; renderStudents(); });
  classFilter.addEventListener('change', function () { studentPage = 1; renderStudents(); });
  teacherFilter.addEventListener('change', function () { studentPage = 1; renderStudents(); });

  document.getElementById('enrol-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('new-name').value.trim();
    var guardian = document.getElementById('new-guardian').value.trim();
    var phone = document.getElementById('new-phone').value.trim();
    var classId = document.getElementById('new-class').value;
    if (!name) { showToast('Give the pupil a name.'); return; }
    if (!guardian) { showToast('Add the guardian\'s name.'); return; }
    if (!phone) { showToast('Add a phone number so the office can reach the family.'); return; }
    var res = enrolStudent(state.students, { name: name, guardian: guardian, phone: phone, classId: classId }, today);
    if (!res.student) { showToast('That class does not exist.'); return; }
    state.students = res.students;
    /* Enrolling issues this month's challan at once. */
    var ch = issueChallan(state.challans, res.student, thisMonth, thisMonth + '-10');
    state.challans = ch.challans;
    save();
    e.target.reset();
    render();
    showToast(res.student.name + ' enrolled in ' + classById(classId).name +
      ' (' + res.student.id + ') — challan ' + formatRs(feeForClass(classId)) + ' issued.');
  });

  /* ---------- Classes ---------- */

  /* One card per class: photo, room, class teacher, monthly fee and
     the pupils on roll, live from the store — an enrolment moves the
     count at once. */
  function renderClasses() {
    var box = document.getElementById('classes-list');
    box.innerHTML = classesSummary(state.students).map(function (c) {
      return '<article class="card photo-card">' +
        '<img src="' + esc(c.photo) + '" alt="' + esc(c.name) + ' classroom" loading="lazy">' +
        '<div class="photo-body">' +
        '<span class="cat">' + esc(c.levelName) + ' · ' + esc(c.teacherName) + '</span>' +
        '<div class="row"><h3>' + esc(c.name) + '</h3><span class="price">' +
        formatRs(c.fee) + ' / mo</span></div>' +
        '<p class="meta">' + c.pupils + ' pupils · ' + esc(c.room) + '</p>' +
        '<p class="meta">' + esc(c.desc) + '</p>' +
        '<p style="margin-top: 10px">' +
        '<button type="button" class="mini-btn primary" data-roster-class="' + c.id + '">View roster</button>' +
        '<button type="button" class="mini-btn" data-register-class="' + c.id + '">Take register</button>' +
        '<button type="button" class="mini-btn" data-enrol-class="' + c.id + '">Enrol here</button>' +
        '</p></div></article>';
    }).join('');

    box.querySelectorAll('[data-roster-class]').forEach(function (b) {
      b.addEventListener('click', function () {
        showClassRoster(b.getAttribute('data-roster-class'));
      });
    });
    box.querySelectorAll('[data-register-class]').forEach(function (b) {
      b.addEventListener('click', function () {
        attClass.value = b.getAttribute('data-register-class');
        showTab('attendance');
        renderAttendance();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    box.querySelectorAll('[data-enrol-class]').forEach(function (b) {
      b.addEventListener('click', function () {
        document.getElementById('new-class').value = b.getAttribute('data-enrol-class');
        showTab('students');
        document.getElementById('new-name').focus();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  /* Show the Students tab with the roster filtered to one class.
     The teacher filter is cleared so the class roster is never
     hidden by a filter from an earlier look. */
  function showClassRoster(classId) {
    classFilter.value = classId;
    teacherFilter.value = '';
    showTab('students');
    renderStudents();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- Attendance ---------- */

  var attClass = document.getElementById('att-class');
  var attDate = document.getElementById('att-date');
  attDate.value = today;
  attDate.max = today;

  function recordFor(studentId, date) {
    return state.attendance.find(function (r) {
      return r.studentId === studentId && r.date === date;
    }) || null;
  }

  function renderAttendance() {
    var classId = attClass.value;
    var date = attDate.value || today;
    var pupils = studentsInClass(state.students, classId);
    var box = document.getElementById('register-list');
    box.innerHTML = pupils.length ? pupils.map(function (s) {
      var rec = recordFor(s.id, date);
      var cur = rec ? rec.status : null;
      function btn(st, label) {
        return '<button type="button" class="att-btn' + (cur === st ? ' on-' + st : '') +
          '" data-att="' + s.id + '" data-status="' + st + '">' + label + '</button>';
      }
      return '<div class="queue-item"><div><b>' + esc(s.name) + '</b> <span class="muted small">' + s.id +
        '</span></div><div>' + btn('present', 'Present') + btn('absent', 'Absent') +
        btn('leave', 'Leave') + '</div></div>';
    }).join('') : '<p class="muted">No pupils in this class yet.</p>';

    box.querySelectorAll('[data-att]').forEach(function (b) {
      b.addEventListener('click', function () {
        var res = markAttendance(state.attendance, b.getAttribute('data-att'),
          classId, date, b.getAttribute('data-status'));
        state.attendance = res.records;
        save();
        renderAttendance();
        renderKpis();
      });
    });

    var day = registerSummary(state.attendance, pupils, date);
    document.getElementById('att-summary').textContent =
      day.marked
        ? day.present + ' present · ' + day.absent + ' absent · ' + day.leave + ' on leave — ' +
          day.marked + ' of ' + day.total + ' marked on ' + date
        : 'No register taken for ' + date + ' yet.';
    var week = classAttendance(state.attendance, classId, lastSchoolDays(3, today));
    document.getElementById('att-week').textContent =
      'Last 3 school days: ' + week.present + ' present of ' + week.total +
      (week.pct == null ? '' : ' (' + week.pct + '%)') + '.';
  }

  attClass.addEventListener('change', renderAttendance);
  attDate.addEventListener('change', renderAttendance);

  document.getElementById('att-export').addEventListener('click', function () {
    var classId = attClass.value;
    var csv = attendanceCsv(state.attendance, state.students, classId, lastSchoolDays(3, today));
    downloadCsv(csv, 'attendance-' + classId + '-' + today + '.csv');
    showToast('Attendance CSV downloaded.');
  });

  /* ---------- Fees ---------- */

  var feesMonth = document.getElementById('fees-month');
  var feesPage = 1;

  function feeMonths() {
    var months = {};
    state.challans.forEach(function (c) { months[c.month] = true; });
    months[thisMonth] = true;
    return Object.keys(months).sort().reverse();
  }

  function fillFeesMonth() {
    var current = feesMonth.value || thisMonth;
    feesMonth.innerHTML = feeMonths().map(function (m) {
      return '<option value="' + m + '"' + (m === current ? ' selected' : '') + '>' + m + '</option>';
    }).join('');
  }

  function renderFees() {
    var month = feesMonth.value || thisMonth;
    document.getElementById('fees-month-label').textContent = month;
    var list = monthChallans(state.challans, month)
      .slice().sort(function (a, b) { return a.studentId < b.studentId ? -1 : 1; });
    var paged = paginate(list, feesPage);
    feesPage = paged.page;
    var body = document.getElementById('fees-body');
    body.innerHTML = paged.rows.length ? paged.rows.map(function (c) {
      var s = studentById(state.students, c.studentId);
      var cls = s ? classById(s.classId) : null;
      var st = challanStatus(c, today);
      var action = c.status === 'paid'
        ? '<span class="muted small">' + esc(c.method || '') + ' · ' + esc(c.paidDate || '') + '</span>'
        : '<select data-method="' + c.id + '" aria-label="Payment method">' +
          PAYMENT_METHODS.map(function (m) { return '<option value="' + m + '">' + m + '</option>'; }).join('') +
          '</select> <button type="button" class="mini-btn primary" data-pay="' + c.id + '">Mark paid</button>';
      return '<tr><td><b>' + c.id + '</b></td><td>' + esc(s ? s.name : c.studentId) + '</td><td>' +
        (cls ? esc(cls.name) : '—') + '</td><td>' + formatRs(c.amount) + '</td><td>' + c.dueDate +
        '</td><td><span class="status ' + st + '">' + st + '</span></td><td>' + esc(c.method || '—') +
        '</td><td>' + action + '</td></tr>';
    }).join('') : '<tr><td colspan="8" class="muted">No challans for this month yet.</td></tr>';

    renderPager('fees-pager', paged, 'challans', function (p) { feesPage = p; renderFees(); });

    body.querySelectorAll('[data-pay]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-pay');
        var sel = body.querySelector('[data-method="' + id + '"]');
        var res = markPaid(state.challans, id, sel ? sel.value : 'cash', today);
        if (!res.ok) { showToast('That challan is already paid.'); return; }
        state.challans = res.challans;
        save();
        render();
        var c = state.challans.find(function (x) { return x.id === id; });
        var s = c ? studentById(state.students, c.studentId) : null;
        showToast(formatRs(c.amount) + ' received for ' + (s ? s.name : id) +
          ' (' + (sel ? sel.value : 'cash') + ').');
      });
    });

    document.getElementById('fees-total').textContent = formatRs(monthCollection(state.challans, month));
    document.getElementById('fees-outstanding').textContent = formatRs(monthOutstanding(state.challans, month));
    document.getElementById('fees-unpaid').textContent = monthUnpaidCount(state.challans, month);
  }

  feesMonth.addEventListener('change', function () { feesPage = 1; renderFees(); });

  document.getElementById('fees-export').addEventListener('click', function () {
    var month = feesMonth.value || thisMonth;
    downloadCsv(feesCsv(state.challans, state.students, month), 'fees-' + month + '.csv');
    showToast('Fees CSV downloaded.');
  });

  /* ---------- Teachers ---------- */

  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/);
    return (parts[0] ? parts[0][0] : '') + (parts[1] ? parts[1][0] : '');
  }

  function renderTeachers() {
    var box = document.getElementById('teachers-list');
    box.innerHTML = TEACHERS.map(function (t) {
      var classes = classesOfTeacher(t.id);
      var pupils = classes.reduce(function (n, c) {
        return n + studentsInClass(state.students, c.id).length;
      }, 0);
      return '<article class="card teacher-card" style="margin-bottom: 16px">' +
        '<div class="teacher-top"><span class="teacher-mono" aria-hidden="true">' +
        esc(initials(t.name)) + '</span><div><div class="row"><h3>' + esc(t.name) +
        '</h3><span class="price">' + t.years + ' years</span></div>' +
        '<p class="meta">' + esc(t.role) + ' · ' + esc(t.subjects) + '</p></div></div>' +
        '<p class="meta">Classes: ' + classes.map(function (c) { return esc(c.name); }).join(', ') +
        ' · ' + pupils + ' pupils</p>' +
        '<button type="button" class="mini-btn primary" data-roster="' + t.id + '">View roster</button></article>';
    }).join('');

    box.querySelectorAll('[data-roster]').forEach(function (b) {
      b.addEventListener('click', function () {
        teacherFilter.value = b.getAttribute('data-roster');
        classFilter.value = '';
        showTab('students');
        renderStudents();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  /* ---------- CSV download ---------- */

  function downloadCsv(csv, filename) {
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 100);
  }

  function render() {
    renderKpis();
    renderStudents();
    renderClasses();
    renderAttendance();
    renderFees();
    renderTeachers();
  }

  fillClassSelects();
  /* ?enrol=Class%201 opens the Admit form with Class 1 preselected
     (the landing's class cards link this way); ?level=primary falls
     back to the first class of that fee level (the fee cards). */
  var enrolClass = parseEnrolParam(window.location.search || '');
  if (enrolClass) {
    document.getElementById('new-class').value = enrolClass;
  } else {
    var levelParam = params.get('level');
    if (levelParam) {
      var lvl = feeByLevel(levelParam);
      if (lvl) {
        var first = CLASSES.find(function (c) { return c.levelId === lvl.id; });
        if (first) document.getElementById('new-class').value = first.id;
      }
    }
  }
  fillFeesMonth();
  render();
})();
