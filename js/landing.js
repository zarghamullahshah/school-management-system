/* The Scholars School — landing page wiring.
   The class cards, teacher cards, fees and stats are in the HTML
   itself; this file only fills the two live lines from the store:
   today's attendance and the November fee collection. */
'use strict';

(function () {
  var state = loadState();
  var today = todayStr();

  /* Today's register: the two classes with seeded attendance. */
  var line = document.getElementById('today-line');
  if (line) {
    var todays = state.attendance.filter(function (r) { return r.date === today; });
    if (!todays.length) {
      line.textContent = 'No register has been taken yet today.';
    } else {
      var s = attendanceSummary(todays);
      line.textContent = s.present + ' of ' + s.total + ' pupils present today' +
        (s.absent ? ', ' + s.absent + ' absent' : '') +
        (s.leave ? ', ' + s.leave + ' on leave' : '') + '.';
    }
  }

  /* November fee collection, live from the challans. */
  var fees = document.getElementById('fees-line');
  if (fees) {
    var collected = monthCollection(state.challans, CHALLAN_MONTH);
    var unpaid = monthUnpaidCount(state.challans, CHALLAN_MONTH);
    fees.textContent = formatRs(collected) + ' in November fees collected so far — ' +
      unpaid + (unpaid === 1 ? ' challan' : ' challans') + ' still unpaid.';
  }
})();
