/* The Scholars School — landing page wiring.
   The class cards, teacher cards, fees and stats are in the HTML
   itself; this file only fills the live lines from the store:
   today's attendance and the current month's fee collection. */
'use strict';

(function () {
  var state = loadState();
  var today = todayStr();
  var thisMonth = today.slice(0, 7);

  /* Today's register, counted against the whole roll: 36 present
     of 48 on roll — every pupil is marked, all six classes seeded. */
  var line = document.getElementById('today-line');
  if (line) {
    var day = registerSummary(state.attendance, state.students, today);
    if (!day.marked) {
      line.textContent = 'No register has been taken yet today.';
    } else {
      line.textContent = day.present + ' of ' + day.total + ' pupils present today' +
        (day.absent ? ', ' + day.absent + ' absent' : '') +
        (day.leave ? ', ' + day.leave + ' on leave' : '') + '.';
    }
  }

  /* The next student ID, live from the roll — the static text says
     SCH-1049, which is right until the next enrolment moves it. */
  var nextId = document.getElementById('next-id');
  if (nextId) nextId.textContent = nextStudentId(state.students);

  /* This month's fee collection, live from the challans. */
  var fees = document.getElementById('fees-line');
  if (fees) {
    var collected = monthCollection(state.challans, thisMonth);
    var unpaid = monthUnpaidCount(state.challans, thisMonth);
    fees.textContent = formatRs(collected) + ' in ' + monthLabel(thisMonth) +
      ' fees collected so far — ' + unpaid +
      (unpaid === 1 ? ' challan' : ' challans') + ' still unpaid.';
  }

  /* The fees section lede carries the same live numbers. */
  var lede = document.getElementById('fees-lede');
  if (lede) {
    var collectedNow = monthCollection(state.challans, thisMonth);
    var unpaidNow = monthUnpaidCount(state.challans, thisMonth);
    lede.textContent = 'Fees are charged by level and paid by the 10th of the month — ' +
      'cash at the office, JazzCash or bank transfer. ' +
      monthLabel(thisMonth) + '\u2019s collection stands at ' + formatRs(collectedNow) +
      ', with ' + unpaidNow + (unpaidNow === 1 ? ' challan' : ' challans') + ' still unpaid.';
  }
})();
