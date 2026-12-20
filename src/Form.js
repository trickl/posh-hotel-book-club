/**
 * The voting form. One form for ever, so its link never changes: each month the nominations,
 * the month and the wording are rewritten in place. The name, month and ranking questions keep
 * their ids; the book cards between them are rebuilt.
 */

function getForm() {
  return FormApp.openById(props().getProperty(PROP.FORM_ID));
}

function ensureForm() {
  if (props().getProperty(PROP.FORM_ID)) return getForm();
  var form = FormApp.create(CLUB);
  props().setProperty(PROP.FORM_ID, form.getId());
  form.setCollectEmail(false)
    .setLimitOneResponsePerUser(false) // would force voters to sign in to Google
    .setAllowResponseEdits(false)
    .setShowLinkToRespondAgain(false)
    .setPublishingSummary(false)       // voters never see others' answers
    .setProgressBar(false)
    .setShuffleQuestions(false);
  try { form.setRequireLogin(false); } catch (e) { /* only exists for Workspace accounts */ }

  var name = form.addTextItem().setTitle('Your name').setRequired(true)
    .setHelpText('As it appears on the club register. Changed your mind? Simply vote again — ' +
      'only your most recent vote is counted.');
  var month = form.addMultipleChoiceItem().setTitle('Voting month').setRequired(true)
    .setChoiceValues(['—']);
  var grid = form.addGridItem().setTitle('Your ranking').setRequired(true)
    .setColumns(GRID_COLUMNS).setRows(['Book one', 'Book two', 'Book three']);
  props().setProperties({
    nameItemId: String(name.getId()), monthItemId: String(month.getId()),
    gridItemId: String(grid.getId()), shortFormUrl: shorten(form)
  });
  return form;
}

function shorten(form) {
  try { return form.shortenFormUrl(form.getPublishedUrl()); }
  catch (e) { return form.getPublishedUrl(); }
}

/** Rewrites the form for a month's nominations and opens it for votes. */
function updateForm(noms, month, deadline) {
  var form = getForm();
  var keep = [PROP.NAME_ITEM, PROP.MONTH_ITEM, PROP.GRID_ITEM].map(function (k) {
    return Number(props().getProperty(k));
  });
  var when = formatUk(deadline);

  form.setTitle(CLUB);
  form.setDescription(
    'Monthly vote  ·  ' + month + '\n\n' +
    'Three books have been nominated from the clubs we follow — ' + listJoin(sourceClubNames()) +
    '. Please read about each one below, then place them in your order of preference.\n\n' +
    'Voting closes ' + when + ' (UK time).\n\n' +
    'Your ballot is private: only the club secretary sees individual votes, and members see ' +
    'only the totals once voting has closed.');
  form.getItemById(keep[1]).asMultipleChoiceItem().setChoiceValues([month])
    .setHelpText('Voting is for the ' + month + ' meeting.');

  form.getItems().forEach(function (item) {
    if (keep.indexOf(item.getId()) < 0) form.deleteItem(item);
  });
  form.addSectionHeaderItem().setTitle('❦  The ' + month + ' nominations')
    .setHelpText('First choice earns 2 points, second choice 1 point, third choice none.');
  noms.forEach(function (n, i) { addBookCard(form, n, i); });

  var grid = form.getItemById(keep[2]).asGridItem();
  grid.setRows(noms.map(gridLabel)).setColumns(GRID_COLUMNS)
    .setHelpText('Give each book a different place — one 1st, one 2nd and one 3rd choice.')
    .setValidation(FormApp.createGridValidation()
      .setHelpText('Please give each book a different place: one 1st, one 2nd and one 3rd.')
      .requireLimitOneResponsePerColumn().build());
  form.moveItem(grid.getIndex(), form.getItems().length - 1);

  // Reopen before the messages: Forms refuses a closed-form message while the form is closed.
  try { form.setPublished(true); } catch (e) { /* older forms are always published */ }
  form.setAcceptingResponses(true);
  form.setConfirmationMessage(
    'Thank you — your vote for ' + month + ' has been received.\n\n' +
    'The result will be shared with members after voting closes on ' + when + '. ' +
    'If you change your mind before then, simply vote again: only your latest vote counts.');
  form.setCustomClosedFormMessage(
    'Voting for ' + month + ' has now closed. Thank you — the result will be shared with ' +
    'members shortly.');
}

function listJoin(items) {
  return items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
}

function gridLabel(n) {
  return n.title + '  —  ' + n.author;
}

function addBookCard(form, n, i) {
  var title = ['I', 'II', 'III'][i] + '.  ' + n.title + '  —  ' + n.author;
  var lines = [n.genre];
  if (n.club) lines.push('Chosen by ' + n.club + (n.sourceMonth ? ', ' + n.sourceMonth : ''));
  if (n.description) lines.push('', n.description);
  if (n.link) lines.push('', 'More about the book: ' + n.link);
  var help = lines.join('\n');
  form.addSectionHeaderItem().setTitle(title).setHelpText(help); // forms hide image help text
  var blob = coverBlob(n.cover);
  if (blob) {
    form.addImageItem().setImage(blob).setTitle('').setAlignment(FormApp.Alignment.CENTER)
      .setWidth(180);
  }
}

function coverBlob(url) {
  if (!url) return null;
  try {
    var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
    return res.getResponseCode() === 200 && res.getContent().length > 2000 ? res.getBlob() : null;
  } catch (e) {
    return null;
  }
}

/** Finds a cover: the URL given, else Open Library or Google Books by ISBN, else by title. */
function resolveCover(n) {
  if (n.cover) return n.cover;
  var isbn = String(n.isbn || '').replace(/[^0-9Xx]/g, '');
  if (isbn) {
    var ol = 'https://covers.openlibrary.org/b/isbn/' + isbn + '-L.jpg?default=false';
    if (coverBlob(ol)) return ol;
    var gb = fetchJson('https://www.googleapis.com/books/v1/volumes?q=isbn:' + isbn);
    var links = gb && gb.items && gb.items[0].volumeInfo.imageLinks;
    if (links && links.thumbnail) {
      return links.thumbnail.replace('http://', 'https://').replace('&edge=curl', '');
    }
  }
  var q = 'https://openlibrary.org/search.json?limit=1&fields=cover_i&title=' +
    encodeURIComponent(n.title) + '&author=' + encodeURIComponent(n.author);
  var found = fetchJson(q);
  var id = found && found.docs && found.docs[0] && found.docs[0].cover_i;
  if (id) return 'https://covers.openlibrary.org/b/id/' + id + '-L.jpg';
  return pagePreviewImage(n.link);
}

/** The preview image (og:image) of the book's information page, e.g. a club's cover picture. */
function pagePreviewImage(url) {
  if (!/^https:\/\//.test(String(url || ''))) return '';
  try {
    var html = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true }).getContentText();
    var m = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    return m && /^https:\/\//.test(m[1]) ? m[1] : '';
  } catch (e) {
    return '';
  }
}

function fetchJson(url) {
  try {
    var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    return res.getResponseCode() === 200 ? JSON.parse(res.getContentText()) : null;
  } catch (e) {
    return null;
  }
}
