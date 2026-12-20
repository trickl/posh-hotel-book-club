/**
 * Pure voting logic: which votes count, and the tally. No Google services are used here,
 * so the same code runs in Apps Script and in the local tests (test/logic.test.js).
 */

var POINTS = [2, 1, 0]; // first, second, third preference

var STATUS = {
  COUNTED: 'Counted',
  SUPERSEDED: 'Superseded by a later vote',
  LATE: 'After the deadline',
  OTHER_MONTH: 'Different month',
  INVALID: 'Incomplete ranking'
};

function normaliseName(name) {
  return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Decides the status of each vote for the month being voted on.
 * votes: [{ts: Date, name, month, prefs: [first, second, third]}]
 * ctx: {month, deadline: Date, titles: [three titles]}
 * Returns one status per vote, in the same order. Votes for other months get OTHER_MONTH.
 */
function classifyVotes(votes, ctx) {
  var statuses = votes.map(function (v) {
    if (String(v.month).trim() !== String(ctx.month).trim()) return STATUS.OTHER_MONTH;
    if (ctx.deadline && v.ts.getTime() > ctx.deadline.getTime()) return STATUS.LATE;
    if (!normaliseName(v.name) || !isValidRanking(v.prefs, ctx.titles)) return STATUS.INVALID;
    return null; // valid so far: counted or superseded, decided below
  });
  var latest = {};
  votes.forEach(function (v, i) {
    if (statuses[i] !== null) return;
    var key = normaliseName(v.name);
    if (latest[key] === undefined || v.ts.getTime() >= votes[latest[key]].ts.getTime()) {
      latest[key] = i;
    }
  });
  return statuses.map(function (s, i) {
    if (s !== null) return s;
    return latest[normaliseName(votes[i].name)] === i ? STATUS.COUNTED : STATUS.SUPERSEDED;
  });
}

function isValidRanking(prefs, titles) {
  if (!prefs || prefs.length !== 3) return false;
  var seen = {};
  for (var i = 0; i < 3; i++) {
    var p = prefs[i];
    if (!p || titles.indexOf(p) < 0 || seen[p]) return false;
    seen[p] = true;
  }
  return true;
}

/**
 * Tallies the counted votes. Returns
 * {rows: [{title, first, second, third, score, rank, tied}], voters, leaders: [titles], tie}
 * rows are sorted by rank, then by first preferences, then title. Rank is shared on equal
 * points (1, 1, 3). tie is true when more than one book shares the top score.
 */
function tally(votes, statuses, titles) {
  var byTitle = {};
  titles.forEach(function (t) {
    byTitle[t] = { title: t, first: 0, second: 0, third: 0, score: 0 };
  });
  var voters = 0;
  votes.forEach(function (v, i) {
    if (statuses[i] !== STATUS.COUNTED) return;
    voters++;
    byTitle[v.prefs[0]].first++;
    byTitle[v.prefs[1]].second++;
    byTitle[v.prefs[2]].third++;
  });
  var rows = titles.map(function (t) {
    var r = byTitle[t];
    r.score = r.first * POINTS[0] + r.second * POINTS[1] + r.third * POINTS[2];
    return r;
  });
  rows.forEach(function (r) {
    r.rank = 1 + rows.filter(function (o) { return o.score > r.score; }).length;
    r.tied = rows.filter(function (o) { return o.score === r.score; }).length > 1;
  });
  rows.sort(function (a, b) {
    return a.rank - b.rank || b.first - a.first || (a.title < b.title ? -1 : 1);
  });
  var leaders = voters === 0 ? [] : rows.filter(function (r) { return r.rank === 1; })
    .map(function (r) { return r.title; });
  return { rows: rows, voters: voters, leaders: leaders, tie: leaders.length > 1 };
}

/** The winner: the sole leader, or the tie-break draw if it is one of the tied leaders. */
function winnerOf(result, tieBreakTitle) {
  if (result.leaders.length === 1) return result.leaders[0];
  if (tieBreakTitle && result.leaders.indexOf(tieBreakTitle) >= 0) return tieBreakTitle;
  return null;
}

/** Converts a grid answer (column chosen per book row) into [first, second, third]. */
function prefsFromGrid(answers, titles, columns) {
  var prefs = [null, null, null];
  (answers || []).forEach(function (col, i) {
    var place = columns.indexOf(col);
    if (place >= 0 && i < titles.length) prefs[place] = titles[i];
  });
  return prefs;
}

if (typeof module !== 'undefined') {
  module.exports = {
    POINTS: POINTS, STATUS: STATUS, normaliseName: normaliseName, classifyVotes: classifyVotes,
    isValidRanking: isValidRanking, tally: tally, winnerOf: winnerOf, prefsFromGrid: prefsFromGrid
  };
}
