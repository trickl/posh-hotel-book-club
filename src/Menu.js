/** The Book Club menu in the spreadsheet, the links, and the Admin Guide tab. */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('❦ Book Club')
    .addItem('Open voting for these nominations', 'openVoting')
    .addItem('Recalculate results', 'recalcFromMenu')
    .addSeparator()
    .addItem('Close voting now', 'closeVotingNow')
    .addItem('Draw tie-break', 'drawTieBreak')
    .addSeparator()
    .addItem('Show the club links', 'showLinks')
    .addItem('Re-check the form for missed votes', 'syncFromMenu')
    .addItem('Rebuild the tabs and styling', 'setupClub')
    .addToUi();
}

function recalcFromMenu() {
  recalc();
  SpreadsheetApp.getActive().toast('Results recalculated.', CLUB, 4);
}

function syncFromMenu() {
  var n = syncVotesFromForm();
  recalc();
  SpreadsheetApp.getActive().toast(n ? n + ' missed vote(s) added.' : 'Every vote was already recorded.', CLUB, 5);
}

function links() {
  var form = getForm();
  return {
    voting: props().getProperty(PROP.SHORT_URL) || form.getPublishedUrl(),
    votingLong: form.getPublishedUrl(),
    results: MEMBERS_PAGE,
    resultsGoogle: ScriptApp.getService().getUrl() || '(not deployed)',
    admin: ss().getUrl(),
    formEditor: form.getEditUrl()
  };
}

function showLinks() {
  var l = links();
  var ui = SpreadsheetApp.getUi();
  ui.alert(CLUB + ' — links',
    'Voting form (share with members, never changes):\n' + l.voting + '\n\n' +
    'Results page (share with members, read-only):\n' + l.results + '\n' +
    '(the same page served by Google: ' + l.resultsGoogle + ')\n\n' +
    'This spreadsheet (private):\n' + l.admin, ui.ButtonSet.OK);
}

function buildGuide() {
  var sh = ensureSheet(SHEETS.GUIDE, 5);
  sh.clear();
  ensureSize(sh, 50, 3);
  sh.setHiddenGridlines(true).setTabColor(PALETTE.gold);
  sh.getRange(1, 1, 50, 3).setBackground(PALETTE.cream).setFontFamily(FONTS.body)
    .setFontColor(PALETTE.ink).setFontSize(12).setWrap(true).setVerticalAlignment('top');
  sh.setColumnWidth(1, 40); sh.setColumnWidth(2, 220); sh.setColumnWidth(3, 620);
  banner(sh, 3, 'The secretary’s guide to the monthly vote');
  var l = links();
  var rows = [
    ['', 'The links', ''],
    ['', 'Voting form', l.voting],
    ['', 'Results page', l.results],
    ['', 'Results (Google copy)', l.resultsGoogle],
    ['', 'This spreadsheet', 'Private — keep it to yourself. ' + l.admin],
    ['', 'Our source book clubs', '']
  ].concat(SOURCE_CLUBS.map(function (c, i) { return [String(i + 1), c.name, c.url]; })).concat([
    ['', 'Each month', ''],
    ['1', 'Enter the books', 'On Current Nominations, type over the three rows: voting month (e.g. ' +
      '"February 2027"), title, author, source club and month, genre, a short description, a ' +
      'link (the source club’s page for the book) and the deadline (date and time, UK). Leave the Cover columns: covers are found ' +
      'automatically from the ISBN or title; paste an image link to choose your own.'],
    ['2', 'Open the vote', 'Book Club ▸ Open voting for these nominations. The form is rewritten ' +
      'with the new books, reopened, and set to close itself at the deadline. The link stays the same.'],
    ['3', 'Share', 'Send members the usual voting link and the results page link.'],
    ['4', 'At the deadline', 'Voting closes by itself. If there is a clear winner the result is ' +
      'published to the results page and written to Nomination History and Reading History.'],
    ['5', 'A tie?', 'Results shows "Tied for first — random draw". Choose Book Club ▸ Draw tie-break; ' +
      'the draw is recorded and the result published.'],
    ['6', 'The meeting', 'On Reading History, add the hotel and meeting date beside the winner. ' +
      'They appear on the results page.'],
    ['', 'Good to know', ''],
    ['', 'Scoring', '2 points for a first preference, 1 for a second, 0 for a third. Only each ' +
      'member’s most recent valid ballot counts; late, incomplete and superseded ballots stay on ' +
      'the Votes tab, marked, but are not counted.'],
    ['', 'Privacy', 'Members never see individual ballots or the count before it is published. ' +
      'The results page shows only published totals, past winners and the current nominations.'],
    ['', 'Closing early', 'Book Club ▸ Close voting now closes and publishes immediately.'],
    ['', 'Changing clubs', 'The source clubs are listed at the top of Config.gs (Extensions ▸ Apps ' +
      'Script). Edit SOURCE_CLUBS there; the dropdown, form wording, this guide and the results ' +
      'page all follow it.']
  ]);
  sh.getRange(4, 1, rows.length, 3).setValues(rows);
  rows.forEach(function (r, i) {
    var row = 4 + i;
    if (!r[0] && !r[2]) {
      sh.getRange(row, 1, 1, 3).merge().setFontFamily(FONTS.display).setFontSize(17)
        .setFontWeight('bold').setFontColor(PALETTE.burgundy)
        .setBorder(null, null, true, null, null, null, PALETTE.gold, SpreadsheetApp.BorderStyle.SOLID);
      sh.setRowHeight(row, 40);
    } else {
      sh.getRange(row, 1).setFontFamily(FONTS.display).setFontSize(16).setFontColor(PALETTE.gold)
        .setFontWeight('bold').setHorizontalAlignment('center');
      sh.getRange(row, 2).setFontWeight('bold').setFontColor(PALETTE.green);
    }
  });
}
