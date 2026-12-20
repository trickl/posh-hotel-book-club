/**
 * Ballots: each form submission becomes one clean row on the Votes tab the moment it arrives,
 * and the count is redone at once.
 */

/** Installable form-submit trigger. */
function onVote(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    recordResponse(e.response);
    recalc();
  } finally {
    lock.releaseLock();
  }
}

function recordResponse(response) {
  var ids = {
    name: Number(props().getProperty(PROP.NAME_ITEM)),
    month: Number(props().getProperty(PROP.MONTH_ITEM)),
    grid: Number(props().getProperty(PROP.GRID_ITEM))
  };
  var answers = {};
  response.getItemResponses().forEach(function (ir) {
    answers[ir.getItem().getId()] = ir.getResponse();
  });
  var titles = getJson(PROP.TITLES, []);
  var prefs = prefsFromGrid(answers[ids.grid], titles, GRID_COLUMNS);
  appendRow(sheet(SHEETS.VOTES), {
    'Submission timestamp': response.getTimestamp(),
    'Member name': String(answers[ids.name] || '').trim(),
    'Voting month': String(answers[ids.month] || ''),
    'First preference': prefs[0] || '',
    'Second preference': prefs[1] || '',
    'Third preference': prefs[2] || '',
    'Response ID': response.getId()
  });
}

/** Reconciliation: records any response of the open vote that the trigger missed. */
function syncVotesFromForm() {
  var opened = props().getProperty(PROP.OPENED_AT);
  var since = opened ? new Date(opened) : new Date(0);
  var seen = {};
  readTable(sheet(SHEETS.VOTES)).forEach(function (v) { seen[v['Response ID']] = true; });
  var added = 0;
  getForm().getResponses(since).forEach(function (r) {
    if (!seen[r.getId()]) { recordResponse(r); added++; }
  });
  if (added) recalc();
  return added;
}

function readVotes() {
  return readTable(sheet(SHEETS.VOTES)).map(function (v) {
    return {
      row: v._row,
      ts: v['Submission timestamp'] instanceof Date ? v['Submission timestamp'] : new Date(v['Submission timestamp']),
      name: v['Member name'],
      month: String(v['Voting month']),
      prefs: [v['First preference'], v['Second preference'], v['Third preference']]
    };
  });
}

function currentContext() {
  var deadline = props().getProperty(PROP.DEADLINE);
  return {
    month: props().getProperty(PROP.MONTH) || '',
    deadline: deadline ? new Date(deadline) : null,
    titles: getJson(PROP.TITLES, [])
  };
}

/** Recounts the open month: marks each ballot's status and rewrites the Results tab. */
function recalc() {
  var ctx = currentContext();
  var votes = readVotes();
  var statuses = classifyVotes(votes, ctx);
  var sh = sheet(SHEETS.VOTES);
  var col = columnsOf(sh)['Status'];
  votes.forEach(function (v, i) {
    if (statuses[i] !== STATUS.OTHER_MONTH) sh.getRange(v.row, col).setValue(statuses[i]);
  });
  var result = tally(votes, statuses, ctx.titles);
  writeResults(result, ctx);
  return result;
}
