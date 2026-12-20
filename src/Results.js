/** The Results tab: the live count for the admin. Members see only what finalise() publishes. */

var RESULT_HEADERS = ['Rank', 'Book title', 'Author', '1st preferences', '2nd preferences',
  '3rd preferences', 'Points', 'Tie'];

function writeResults(result, ctx) {
  var sh = sheet(SHEETS.RESULTS);
  var noms = nominationsByTitle();
  var state = props().getProperty(PROP.STATE) || 'open';
  var tieBreak = getJson(PROP.TIE_BREAK, null);
  var winner = winnerOf(result, tieBreak && tieBreak.title);

  sh.getRange(2, 1).setValue('The count for ' + (ctx.month || '—') +
    '  ·  2 points for a first preference, 1 for a second, 0 for a third');
  sh.getRange(4, 1, 16, RESULT_HEADERS.length).breakApart().clear()
    .setBackground(PALETTE.cream).setFontFamily(FONTS.body).setFontColor(PALETTE.ink);

  var rows = result.rows.map(function (r) {
    var tie = '';
    if (r.tied) tie = r.rank === 1 && result.voters ? 'Tied for first — random draw' : 'Tied';
    return [r.rank, r.title, (noms[r.title] || {}).author || '', r.first, r.second, r.third,
      r.score, tie];
  });
  if (rows.length) {
    var table = sh.getRange(4, 1, rows.length, RESULT_HEADERS.length).setValues(rows)
      .setFontSize(12).setVerticalAlignment('middle')
      .setBorder(null, null, true, null, null, true, PALETTE.goldPale, SpreadsheetApp.BorderStyle.SOLID);
    sh.getRange(4, 2, rows.length, 1).setFontFamily(FONTS.display).setFontSize(15).setFontWeight('bold')
      .setFontColor(PALETTE.burgundy);
    sh.getRange(4, 1, rows.length, 1).setHorizontalAlignment('center').setFontWeight('bold');
    sh.getRange(4, 4, rows.length, 4).setHorizontalAlignment('center');
    sh.getRange(4, 7, rows.length, 1).setFontWeight('bold').setFontColor(PALETTE.green);
    sh.getRange(4, 8, rows.length, 1).setFontColor(PALETTE.burgundy).setFontStyle('italic');
    for (var i = 0; i < rows.length; i++) sh.setRowHeight(4 + i, 34);
    if (winner) {
      var w = result.rows.map(function (r) { return r.title; }).indexOf(winner);
      sh.getRange(4 + w, 1, 1, RESULT_HEADERS.length).setBackground(PALETTE.goldPale);
    }
    table.setBorder(true, true, true, true, null, null, PALETTE.gold, SpreadsheetApp.BorderStyle.SOLID);
  }

  var winnerText = winner ? '✦  ' + winner + ' — ' + ((noms[winner] || {}).author || '')
    : result.voters === 0 ? 'No votes counted yet'
    : 'Tie between ' + result.leaders.join(' and ') + ' — choose Book Club ▸ Draw tie-break';
  var stateText = {
    open: 'Voting open until ' + (ctx.deadline ? formatUk(ctx.deadline) : '—') +
      '. Members cannot see these figures.',
    closed: 'Voting closed. Waiting for the tie-break draw before the result is published.',
    published: 'Voting closed. Result published to members ' +
      (getJson(PROP.PUBLISHED, {}).publishedAt ? formatUk(new Date(getJson(PROP.PUBLISHED, {}).publishedAt)) : '') + '.'
  }[state];
  var summary = [
    [state === 'open' ? 'Leading book' : 'Winning book', winnerText],
    ['Valid voters', result.voters],
    ['Status', stateText],
    ['Tie-break', tieBreak ? 'Drawn at random on ' + formatUk(new Date(tieBreak.at)) + ' from ' +
      tieBreak.among.join(', ') + ': ' + tieBreak.title : (result.tie && result.voters ? 'Needed' : 'Not needed')],
    ['Counting rule', 'Each member’s most recent valid ballot for the month counts; earlier, ' +
      'late and incomplete ballots are listed on the Votes tab but not counted.']
  ];
  var top = 9;
  summary.forEach(function (s, i) {
    var r = top + i;
    sh.getRange(r, 1, 1, 2).merge().setValue(s[0]).setFontFamily(FONTS.display).setFontSize(13)
      .setFontWeight('bold').setFontColor(PALETTE.green).setHorizontalAlignment('right');
    sh.getRange(r, 3, 1, 6).merge().setValue(s[1]).setWrap(true).setFontSize(12)
      .setHorizontalAlignment('left');
    sh.setRowHeight(r, i === 0 ? 40 : 30);
  });
  sh.getRange(top, 3).setFontFamily(FONTS.display).setFontSize(18).setFontWeight('bold')
    .setFontColor(PALETTE.burgundy);
  sh.getRange(top, 1, summary.length, 8)
    .setBorder(true, null, true, null, null, null, PALETTE.gold, SpreadsheetApp.BorderStyle.DOUBLE);
}

function nominationsByTitle() {
  var map = {};
  readNominations().forEach(function (n) { map[n.title] = n; });
  return map;
}

function readNominations() {
  return readTable(sheet(SHEETS.NOMINATIONS)).filter(function (r) { return r['Book title']; })
    .map(function (r) {
      return {
        row: r._row, month: String(r['Voting month']).trim(), title: String(r['Book title']).trim(),
        author: r['Author'], club: r['Source book club'], sourceMonth: r['Source selection month'],
        genre: r['Genre'], description: r['Description'], link: r['Book information link'],
        deadline: r['Voting deadline'], isbn: r['ISBN (optional)'],
        cover: r['Cover image URL (optional)']
      };
    });
}
