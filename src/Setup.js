/**
 * First-time setup: builds every tab in the house style, seeds the January 2027 nominations,
 * creates the voting form and opens the vote. Safe to run again: it restyles the tabs and
 * keeps the data, the form and its link.
 */
function setupClub() {
  var book = ss();
  props().setProperty(PROP.SHEET_ID, book.getId());
  book.rename(CLUB);
  book.setSpreadsheetTimeZone('Europe/London');

  var noms = ensureSheet(SHEETS.NOMINATIONS, 0);
  styleTab(noms, {
    headers: HEADERS.NOMINATIONS, rows: 40, tab: PALETTE.burgundy,
    subtitle: 'This month’s three nominations — enter them here, then choose Book Club ▸ Open voting',
    widths: [96, 120, 190, 150, 170, 120, 170, 420, 200, 160, 130, 200]
  });
  noms.getRange('B4:B40').setNumberFormat('@');
  noms.getRange('F4:F40').setNumberFormat('@');
  noms.getRange('K4:K40').setNumberFormat('@');
  noms.getRange('J4:J40').setNumberFormat('d mmmm yyyy, hh:mm');
  noms.getRange('C4:C40').setFontFamily(FONTS.display).setFontSize(14).setFontWeight('bold')
    .setFontColor(PALETTE.burgundy).setWrap(true);
  noms.getRange('H4:H40').setWrap(true).setFontSize(10).setVerticalAlignment('top');
  noms.getRange('K3:L3').setBackground(PALETTE.green);
  noms.getRange('E4:E40').setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(sourceClubNames(), true).setAllowInvalid(true)
    .setHelpText('One of our source book clubs: ' + sourceClubNames().join(', ') + '.').build());
  if (!props().getProperty(PROP.STATE)) { // never opened: (re)seed, even after a cut-short run
    noms.getRange(HEADER_ROW + 1, 1, 40 - HEADER_ROW, HEADERS.NOMINATIONS.length).clearContent();
    seedJanuary2027(noms);
  }
  coverFormulas(noms);

  var votes = ensureSheet(SHEETS.VOTES, 1);
  styleTab(votes, {
    headers: HEADERS.VOTES, rows: 1000, tab: PALETTE.green,
    subtitle: 'Every ballot, filled in by the voting form — private to the club secretary',
    widths: [170, 170, 120, 190, 190, 190, 210, 240]
  });
  votes.getRange('A4:A1000').setNumberFormat('d mmm yyyy, hh:mm:ss');
  votes.getRange('C4:C1000').setNumberFormat('@');
  votes.getRange('H4:H1000').setFontColor(PALETTE.muted).setFontSize(8);
  statusColours(votes);

  var results = ensureSheet(SHEETS.RESULTS, 2);
  styleTab(results, {
    headers: RESULT_HEADERS, rows: 20, tab: PALETTE.gold,
    subtitle: 'The count — 2 points for a first preference, 1 for a second, 0 for a third',
    widths: [70, 220, 170, 120, 120, 120, 90, 190]
  });
  results.getBandings().forEach(function (b) { b.remove(); });

  var nh = ensureSheet(SHEETS.NOM_HISTORY, 3);
  styleTab(nh, {
    headers: HEADERS.NOM_HISTORY, rows: 600, tab: PALETTE.muted,
    subtitle: 'Every book ever nominated, with its points',
    widths: [130, 230, 180, 200, 80, 80]
  });
  nh.getRange('A4:A600').setNumberFormat('@');
  wonColours(nh);

  var rh = ensureSheet(SHEETS.READING, 4);
  styleTab(rh, {
    headers: HEADERS.READING, rows: 300, tab: PALETTE.green,
    subtitle: 'The books we have read together — add the hotel and meeting date for each',
    widths: [130, 230, 180, 240, 170]
  });
  rh.getRange('A4:A300').setNumberFormat('@');
  rh.getRange('E4:E300').setNumberFormat('dddd d mmmm yyyy');

  ['Sheet1', 'Sheet 1'].forEach(function (n) {
    var s = book.getSheetByName(n);
    if (s && book.getSheets().length > 1) book.deleteSheet(s);
  });

  ensureForm();
  installSubmitTrigger();
  if (!props().getProperty(PROP.STATE)) openVoting(true);
  buildGuide();
  book.setActiveSheet(noms);
  return links();
}

function ensureSheet(name, index) {
  var book = ss();
  var sh = book.getSheetByName(name) || book.insertSheet(name, index);
  return sh;
}

function seedJanuary2027(sh) {
  var deadline = Utilities.parseDate('2026-12-23 23:59', 'Europe/London', 'yyyy-MM-dd HH:mm');
  var rows = [
    ['The Sideways Life of Denny Voss', 'Holly Kennedy', 'The Gloss Book Club', 'January 2027',
      'Contemporary fiction, mystery',
      'An unconventional murder mystery following a man with a developmental disability who, ' +
      'after being charged with murder, begins to uncover unexpected truths about himself, his ' +
      'family and the world around him.',
      'https://theglossbookclub.com/book/the-sideways-life-of-denny-voss/', ''],
    ['Pachinko', 'Min Jin Lee', 'BBC Radio 4 Bookclub', 'January 2027', 'Historical fiction',
      'A sweeping saga of four generations of a Korean family, from a fishing village near ' +
      'Busan in the early twentieth century to Osaka and Tokyo, where as migrants they face ' +
      'prejudice and poverty and make a precarious living from the pachinko parlours.',
      'https://books.google.com/books?vid=ISBN9781786691378', '9781786691378'],
    ['Black Bag', 'Luke Kennard', 'Booker of the Month', 'January 2027',
      'Contemporary literary fiction and satire',
      'A broke, out-of-work actor signs up for a university experiment run by the enigmatic ' +
      'Dr Blend: he must spend his days inside a black bag that covers him entirely, unable to ' +
      'speak or interact. A warped campus novel, a sly study of masculinity and an off-kilter ' +
      'love story.',
      'https://thebookerprizes.com/the-booker-library/books/black-bag', '9781399826112']
  ];
  rows.forEach(function (r) {
    appendRow(sh, {
      'Voting month': 'January 2027', 'Book title': r[0], 'Author': r[1],
      'Source book club': r[2], 'Source selection month': r[3], 'Genre': r[4],
      'Description': r[5], 'Book information link': r[6], 'Voting deadline': deadline,
      'ISBN (optional)': r[7]
    });
  });
}

/** The Cover column shows each nomination's cover, as an image in the cell (no external formula). */
function coverFormulas(sh) {
  var cols = columnsOf(sh);
  for (var r = HEADER_ROW + 1; r <= HEADER_ROW + 3; r++) {
    var url = String(sh.getRange(r, cols['Cover image URL (optional)']).getValue() || '');
    var cell = sh.getRange(r, cols['Cover']);
    if (/^https:\/\//.test(url)) {
      try {
        cell.setValue(SpreadsheetApp.newCellImage().setSourceUrl(url)
          .setAltTextTitle('Cover').build());
      } catch (e) {
        cell.setValue('');
      }
    } else {
      cell.setValue('');
    }
    sh.setRowHeight(r, 150);
  }
}

function statusColours(sh) {
  var range = sh.getRange('G4:G1000');
  var rules = [
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(STATUS.COUNTED)
      .setFontColor(PALETTE.green).setBold(true).setRanges([range]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextContains('Superseded')
      .setFontColor(PALETTE.muted).setItalic(true).setRanges([range]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(
      '=AND(G4<>"",G4<>"' + STATUS.COUNTED + '",ISERROR(SEARCH("Superseded",G4)))')
      .setFontColor(PALETTE.burgundy).setRanges([range]).build()
  ];
  sh.setConditionalFormatRules(rules);
}

function wonColours(sh) {
  var range = sh.getRange('A4:F600');
  sh.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$F4="Yes"')
      .setBackground(PALETTE.goldPale).setFontColor(PALETTE.green).setBold(true)
      .setRanges([range]).build()
  ]);
}

function installSubmitTrigger() {
  var exists = ScriptApp.getProjectTriggers().some(function (t) {
    return t.getHandlerFunction() === 'onVote';
  });
  if (!exists) ScriptApp.newTrigger('onVote').forForm(getForm()).onFormSubmit().create();
}
