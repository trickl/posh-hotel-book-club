/**
 * The members' results page (a web app anyone with the link can open, no Google account).
 * It reads only what is public: the current nominations, the published result and the history
 * tabs. It never reads the Votes tab or the live count. With ?format=json it serves the same
 * public data to the GitHub Pages copy (docs/index.html).
 */
function doGet(e) {
  if (e && e.parameter && e.parameter.format === 'json') { // read by the GitHub Pages copy
    return ContentService.createTextOutput(JSON.stringify(publicData()))
      .setMimeType(ContentService.MimeType.JSON);
  }
  var t = HtmlService.createTemplateFromFile('Page');
  t.payload = JSON.stringify(publicData()).replace(/</g, '\\u003c');
  return t.evaluate().setTitle(CLUB)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function publicData() {
  var state = props().getProperty(PROP.STATE) || 'open';
  var deadline = props().getProperty(PROP.DEADLINE);
  var published = getJson(PROP.PUBLISHED, null);
  var month = props().getProperty(PROP.MONTH);
  var noms = readNominations().filter(function (n) { return n.month === month; }).map(function (n) {
    return {
      title: n.title, author: n.author, genre: n.genre, club: n.club, sourceMonth: n.sourceMonth,
      description: n.description, link: n.link, cover: n.cover
    };
  });
  var reading = readTable(sheet(SHEETS.READING)).map(function (r) {
    var d = r['Meeting date'];
    return {
      month: String(r['Month']), title: r['Winning book'], author: r['Author'], hotel: r['Hotel'],
      date: d instanceof Date ? formatUk(d, 'EEEE d MMMM yyyy') : String(d || '')
    };
  }).reverse();
  var history = {};
  readTable(sheet(SHEETS.NOM_HISTORY)).forEach(function (r) {
    var m = String(r['Month']);
    (history[m] = history[m] || []).push({
      title: r['Book title'], author: r['Author'], club: r['Source book club'],
      points: r['Points'], won: r['Won'] === 'Yes'
    });
  });
  var archive = Object.keys(history).map(function (m) { return { month: m, books: history[m] }; })
    .reverse();
  return {
    club: CLUB, state: state, month: month, sources: SOURCE_CLUBS,
    deadline: deadline ? formatUk(new Date(deadline)) : '',
    votingUrl: props().getProperty(PROP.SHORT_URL),
    nominations: state === 'published' ? [] : noms,
    result: published,
    reading: reading,
    archive: archive
  };
}
