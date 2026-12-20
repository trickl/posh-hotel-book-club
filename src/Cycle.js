/** The monthly cycle: open the vote, close it at the deadline, draw a tie-break, publish. */

function openVoting(quiet) {
  var ui = quiet === true ? null : uiOrNull(); // no dialogs when run from the editor
  var noms = readNominations();
  var problem = nominationProblem(noms);
  if (problem) {
    if (ui) ui.alert('Not ready to open voting', problem, ui.ButtonSet.OK);
    else throw new Error(problem);
    return;
  }
  var month = noms[0].month;
  var deadline = noms[0].deadline;
  var state = props().getProperty(PROP.STATE);
  var oldMonth = props().getProperty(PROP.MONTH);
  if (ui && oldMonth && oldMonth !== month && state !== 'published') {
    var go = ui.alert('The ' + oldMonth + ' vote has no published result',
      'Opening ' + month + ' now replaces it without a result. Continue?', ui.ButtonSet.YES_NO);
    if (go !== ui.Button.YES) return;
  }
  var sh = sheet(SHEETS.NOMINATIONS);
  var coverCol = columnsOf(sh)['Cover image URL (optional)'];
  noms.forEach(function (n) {
    if (!n.cover) {
      n.cover = resolveCover(n);
      if (n.cover) sh.getRange(n.row, coverCol).setValue(n.cover);
    }
  });
  coverFormulas(sh);

  updateForm(noms, month, deadline);
  var p = {};
  p[PROP.MONTH] = month;
  p[PROP.DEADLINE] = deadline.toISOString();
  p[PROP.OPENED_AT] = new Date().toISOString();
  p[PROP.TITLES] = JSON.stringify(noms.map(function (n) { return n.title; }));
  p[PROP.STATE] = 'open';
  props().setProperties(p);
  props().deleteProperty(PROP.TIE_BREAK);
  scheduleClose(deadline);
  recalc();
  if (ui) {
    ui.alert('Voting is open for ' + month,
      'The form now shows the three nominations and closes automatically ' + formatUk(deadline) +
      ' (UK time).\n\nVoting link (unchanged): ' + props().getProperty(PROP.SHORT_URL),
      ui.ButtonSet.OK);
  }
}

function uiOrNull() {
  try { return SpreadsheetApp.getUi(); } catch (e) { return null; }
}

function nominationProblem(noms) {
  if (noms.length !== 3) return 'Current Nominations needs exactly three books; it has ' + noms.length + '.';
  var months = noms.map(function (n) { return n.month; });
  if (!months[0] || months.some(function (m) { return m !== months[0]; })) {
    return 'Give all three books the same voting month (for example "February 2027").';
  }
  var titles = noms.map(function (n) { return n.title; });
  if (titles.some(function (t, i) { return titles.indexOf(t) !== i; })) return 'Two books share a title.';
  var d = noms[0].deadline;
  if (!(d instanceof Date)) return 'Enter the voting deadline as a date and time, e.g. 23/01/2027 23:59.';
  if (noms.some(function (n) { return !(n.deadline instanceof Date) || n.deadline.getTime() !== d.getTime(); })) {
    return 'Give all three books the same voting deadline.';
  }
  if (d.getTime() <= Date.now()) return 'The voting deadline is in the past.';
  if (noms.some(function (n) { return !n.author; })) return 'Each book needs an author.';
  return null;
}

function scheduleClose(deadline) {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'closeVoting') ScriptApp.deleteTrigger(t);
  });
  // One minute after the deadline, so a ballot sent at 23:59 is always in.
  ScriptApp.newTrigger('closeVoting').timeBased().at(new Date(deadline.getTime() + 60000)).create();
}

/** Time trigger at the deadline (also run by "Close voting now"). */
function closeVoting(e, force) {
  var ctx = currentContext();
  if (!force && ctx.deadline && Date.now() < ctx.deadline.getTime()) return; // a stale trigger
  if (props().getProperty(PROP.STATE) !== 'open') return;
  getForm().setAcceptingResponses(false);
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'closeVoting') ScriptApp.deleteTrigger(t);
  });
  syncVotesFromForm();
  props().setProperty(PROP.STATE, 'closed');
  var result = recalc();
  if (winnerOf(result, null) || result.voters === 0) finalise();
}

function closeVotingNow() {
  var ui = SpreadsheetApp.getUi();
  var go = ui.alert('Close voting now?', 'The form stops accepting votes and the result is ' +
    'published to members (unless there is a tie to draw).', ui.ButtonSet.YES_NO);
  if (go === ui.Button.YES) closeVoting(null, true);
}

function drawTieBreak() {
  var ui = SpreadsheetApp.getUi();
  var result = recalc();
  if (props().getProperty(PROP.STATE) === 'open') {
    ui.alert('Voting is still open', 'Draw the tie-break once voting has closed.', ui.ButtonSet.OK);
    return;
  }
  if (!result.tie) {
    ui.alert('No tie to break', 'There is a clear winner, so no draw is needed.', ui.ButtonSet.OK);
    return;
  }
  var go = ui.alert('Draw a winner at random?', result.leaders.join(', ') + ' are tied on ' +
    result.rows[0].score + ' points. One will be drawn at random and the result published.',
    ui.ButtonSet.YES_NO);
  if (go !== ui.Button.YES) return;
  var pick = drawAndPublish(result);
  ui.alert('The draw has chosen ' + pick, 'The result is now published to members.', ui.ButtonSet.OK);
}

/** Draws one of the tied leaders at random, records the draw and publishes. */
function drawAndPublish(result) {
  var pick = result.leaders[Math.floor(Math.random() * result.leaders.length)];
  setJson(PROP.TIE_BREAK, { title: pick, among: result.leaders, at: new Date().toISOString() });
  finalise();
  return pick;
}

/** Publishes the result to the members' page and records it in both history tabs. */
function finalise() {
  var ctx = currentContext();
  var result = recalc();
  var tieBreak = getJson(PROP.TIE_BREAK, null);
  var winner = winnerOf(result, tieBreak && tieBreak.title);
  var noms = nominationsByTitle();
  var books = result.rows.map(function (r) {
    var n = noms[r.title] || {};
    return {
      title: r.title, author: n.author || '', genre: n.genre || '', club: n.club || '',
      sourceMonth: n.sourceMonth || '', cover: n.cover || '', link: n.link || '',
      first: r.first, second: r.second, third: r.third, score: r.score, rank: r.rank, tied: r.tied
    };
  }).sort(function (a, b) { // the drawn winner heads its tied group
    return a.rank - b.rank || (b.title === winner) - (a.title === winner);
  });
  setJson(PROP.PUBLISHED, {
    month: ctx.month, books: books, winner: winner, voters: result.voters,
    tieBreak: tieBreak, publishedAt: new Date().toISOString()
  });
  props().setProperty(PROP.STATE, 'published');
  recordHistory(ctx.month, books, winner);
  recalc();
}

function recordHistory(month, books, winner) {
  var nh = sheet(SHEETS.NOM_HISTORY);
  readTable(nh).filter(function (r) { return String(r['Month']) === month; })
    .map(function (r) { return r._row; }).reverse()
    .forEach(function (row) { nh.deleteRow(row); });
  books.forEach(function (b) {
    appendRow(nh, {
      'Month': month, 'Book title': b.title, 'Author': b.author, 'Source book club': b.club,
      'Points': b.score, 'Won': b.title === winner ? 'Yes' : 'No'
    });
  });
  if (!winner) return;
  var rh = sheet(SHEETS.READING);
  var w = books.filter(function (b) { return b.title === winner; })[0];
  var existing = readTable(rh).filter(function (r) { return String(r['Month']) === month; })[0];
  if (existing) {
    var cols = columnsOf(rh);
    rh.getRange(existing._row, cols['Winning book']).setValue(w.title);
    rh.getRange(existing._row, cols['Author']).setValue(w.author);
  } else {
    appendRow(rh, { 'Month': month, 'Winning book': w.title, 'Author': w.author });
  }
}
