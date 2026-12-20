/** The house style for every tab: a cream page, a burgundy title, gold rules, green accents. */

function styleTab(sh, opts) {
  var cols = opts.headers.length;
  var maxRows = opts.rows || 300;
  ensureSize(sh, maxRows, cols);
  sh.setHiddenGridlines(true);
  sh.setTabColor(opts.tab || PALETTE.burgundy);
  sh.getRange(1, 1, maxRows, cols)
    .setBackground(PALETTE.cream).setFontFamily(FONTS.body).setFontSize(11)
    .setFontColor(PALETTE.ink).setVerticalAlignment('middle');

  banner(sh, cols, opts.subtitle);

  var head = sh.getRange(HEADER_ROW, 1, 1, cols);
  head.setValues([opts.headers]).setBackground(PALETTE.burgundy).setFontColor(PALETTE.cream)
    .setFontFamily(FONTS.body).setFontWeight('bold').setFontSize(10.5).setWrap(true)
    .setHorizontalAlignment('left')
    .setBorder(null, null, true, null, null, null, PALETTE.gold, SpreadsheetApp.BorderStyle.SOLID_THICK);
  sh.setRowHeight(HEADER_ROW, 36);
  sh.setFrozenRows(HEADER_ROW);

  var body = sh.getRange(HEADER_ROW + 1, 1, maxRows - HEADER_ROW, cols);
  sh.getBandings().forEach(function (b) { b.remove(); });
  body.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, false, false)
    .setFirstRowColor(PALETTE.paper).setSecondRowColor(PALETTE.cream);
  body.setBorder(null, null, null, null, null, true, PALETTE.goldPale,
    SpreadsheetApp.BorderStyle.SOLID);

  (opts.widths || []).forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
}

function banner(sh, cols, subtitle) {
  sh.getRange(1, 1, 2, cols).breakApart();
  sh.getRange(1, 1, 1, cols).merge().setValue('❦  ' + CLUB + '  ❦')
    .setFontFamily(FONTS.display).setFontSize(24).setFontWeight('bold')
    .setFontColor(PALETTE.burgundy).setHorizontalAlignment('center')
    .setBackground(PALETTE.cream);
  sh.getRange(2, 1, 1, cols).merge().setValue(subtitle || '')
    .setFontFamily(FONTS.display).setFontStyle('italic').setFontSize(13)
    .setFontColor(PALETTE.green).setHorizontalAlignment('center')
    .setBorder(null, null, true, null, null, null, PALETTE.gold, SpreadsheetApp.BorderStyle.DOUBLE);
  sh.setRowHeight(1, 52);
  sh.setRowHeight(2, 30);
}

function ensureSize(sh, rows, cols) {
  if (sh.getMaxRows() < rows) sh.insertRowsAfter(sh.getMaxRows(), rows - sh.getMaxRows());
  if (sh.getMaxColumns() < cols) sh.insertColumnsAfter(sh.getMaxColumns(), cols - sh.getMaxColumns());
  if (sh.getMaxColumns() > cols) sh.deleteColumns(cols + 1, sh.getMaxColumns() - cols);
}

/** Map of header name to 1-based column for a tab whose headers are on HEADER_ROW. */
function columnsOf(sh) {
  var heads = sh.getRange(HEADER_ROW, 1, 1, sh.getLastColumn()).getValues()[0];
  var map = {};
  heads.forEach(function (h, i) { if (h) map[String(h).trim()] = i + 1; });
  return map;
}

/** Data rows below the header, as objects keyed by header name. Blank rows are skipped. */
function readTable(sh) {
  var last = sh.getLastRow();
  if (last <= HEADER_ROW) return [];
  var heads = sh.getRange(HEADER_ROW, 1, 1, sh.getLastColumn()).getValues()[0];
  return sh.getRange(HEADER_ROW + 1, 1, last - HEADER_ROW, heads.length).getValues()
    .map(function (row, i) {
      var o = { _row: HEADER_ROW + 1 + i };
      heads.forEach(function (h, j) { if (h) o[String(h).trim()] = row[j]; });
      return o;
    })
    .filter(function (o) {
      return heads.some(function (h) { return h && h !== 'Cover' && o[String(h).trim()] !== ''; });
    });
}

function appendRow(sh, obj) {
  var cols = columnsOf(sh);
  var row = new Array(sh.getLastColumn()).fill('');
  Object.keys(obj).forEach(function (k) { if (cols[k]) row[cols[k] - 1] = obj[k]; });
  var r = Math.max(sh.getLastRow(), HEADER_ROW) + 1;
  sh.getRange(r, 1, 1, row.length).setValues([row]);
  return r;
}
