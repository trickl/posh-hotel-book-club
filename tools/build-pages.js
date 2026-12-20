// Builds docs/index.html (the GitHub Pages copy of the members' page) from src/Page.html.
// The Pages copy fetches the same public data from the Apps Script web app as JSON.
const fs = require('fs');
const path = require('path');
const WEB_APP = 'https://script.google.com/macros/s/AKfycbzVIQRnEb0bDQBkPxEuRt8hp9X1Qmg9A7zG2bmd-9t4zCsj7-j9ys5--MsQYy09Oix5/exec';
const root = path.join(__dirname, '..');
let page = fs.readFileSync(path.join(root, 'src/Page.html'), 'utf8');
const swap = (from, to) => {
  if (!page.includes(from)) throw new Error('Page.html has changed: ' + from);
  page = page.replace(from, to);
};
swap('<base target="_top">\n', '<title>The Posh Hotel Book Club</title>\n<link rel="icon" href="crest.svg">\n' +
  '<meta name="description" content="Nominations, results and our reading history.">\n' +
  '<meta property="og:title" content="The Posh Hotel Book Club">\n' +
  '<meta property="og:description" content="Nominations, results and our reading history.">\n' +
  '<meta property="og:image" content="share.png">\n');
swap('  var DATA = <?!= payload ?>;', "  var WEB_APP = '" + WEB_APP + "?format=json';");
swap('  render(DATA);',
  "  document.getElementById('app').innerHTML = '<p class=\"sub\">Opening the ledger…</p>';\n" +
  "  fetch(WEB_APP).then(function (r) { return r.json(); }).then(render).catch(function () {\n" +
  "    document.getElementById('app').innerHTML = '<div class=\"empty\">The results could not be loaded just now. Please try again shortly.</div>';\n" +
  '  });');
fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/index.html'), page);
console.log('docs/index.html written');
