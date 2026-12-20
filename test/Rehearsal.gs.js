/** Copy into the Apps Script project to rehearse a vote end to end (it closes and reopens the live form).
 *
 * End-to-end rehearsal (temporary). Run in order from the editor:
 *   rehearseClearWinner  closes voting on the ballots cast through the form and publishes
 *   rehearseTie          reopens, adds a three-way tie and a late ballot, closes, draws, publishes
 *   rehearseCleanUp      removes every test ballot and result and reopens the real vote
 * Each logs what it found.
 */
function rehearseClearWinner() {
  closeVoting(null, true);
  logState('clear winner');
}

function rehearseTie() {
  openVoting(true);
  var deadline = currentContext().deadline;
  var votes = sheet(SHEETS.VOTES);
  var add = function (name, ts, prefs) {
    appendRow(votes, {
      'Submission timestamp': ts, 'Member name': name, 'Voting month': 'January 2027',
      'First preference': prefs[0], 'Second preference': prefs[1], 'Third preference': prefs[2],
      'Response ID': 'rehearsal'
    });
  };
  add('Test Dave', new Date(), ['Black Bag', 'The Sideways Life of Denny Voss', 'Pachinko']);
  add('Test Late', new Date(deadline.getTime() + 3600000), ['Pachinko', 'Black Bag', 'The Sideways Life of Denny Voss']);
  closeVoting(null, true);
  logState('tie, before the draw');
  var pick = drawAndPublish(recalc());
  Logger.log('Drawn: ' + pick);
  logState('tie, after the draw');
}

function rehearseCleanUp() {
  var votes = sheet(SHEETS.VOTES);
  if (votes.getLastRow() > HEADER_ROW) votes.deleteRows(HEADER_ROW + 1, votes.getLastRow() - HEADER_ROW);
  [SHEETS.NOM_HISTORY, SHEETS.READING].forEach(function (name) {
    var sh = sheet(name);
    readTable(sh).filter(function (r) { return String(r['Month']) === 'January 2027'; })
      .map(function (r) { return r._row; }).reverse().forEach(function (row) { sh.deleteRow(row); });
  });
  getForm().deleteAllResponses();
  props().deleteProperty(PROP.PUBLISHED);
  openVoting(true);
  logState('cleaned up');
}

function logState(label) {
  var votes = readTable(sheet(SHEETS.VOTES)).map(function (v) {
    return v['Member name'] + ': ' + [v['First preference'], v['Second preference'], v['Third preference']].join(' > ') + ' [' + v['Status'] + ']';
  });
  Logger.log('--- ' + label + ' --- state=' + props().getProperty(PROP.STATE) +
    ' accepting=' + getForm().isAcceptingResponses() +
    ' triggers=' + ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }).join(','));
  Logger.log('Votes:\n' + votes.join('\n'));
  Logger.log('Published: ' + props().getProperty(PROP.PUBLISHED));
  Logger.log('Nomination History: ' + JSON.stringify(readTable(sheet(SHEETS.NOM_HISTORY)).map(function (r) { return [r['Month'], r['Book title'], r['Points'], r['Won']]; })));
  Logger.log('Reading History: ' + JSON.stringify(readTable(sheet(SHEETS.READING)).map(function (r) { return [r['Month'], r['Winning book']]; })));
}
