/** Names, columns and the house style, in one place. */

var CLUB = 'The Posh Hotel Book Club';

// The members' results page on GitHub Pages; it reads this script's public JSON feed.
var MEMBERS_PAGE = 'https://trickl.github.io/posh-hotel-book-club/';

var PALETTE = {
  cream: '#F8F3E6',
  paper: '#FFFCF5',
  burgundy: '#6B1F2C',
  green: '#1F3A2D',
  gold: '#B39359',
  goldPale: '#E9DDC2',
  ink: '#2B2522',
  muted: '#7A6E62'
};

// The clubs whose selections we nominate from, in order. Edit here if the club changes them.
var SOURCE_CLUBS = [
  { name: 'The Gloss Book Club', url: 'https://theglossbookclub.com/book/' },
  { name: 'BBC Radio 4 Bookclub',
    url: 'https://www.bbc.co.uk/programmes/articles/5KrxVxk6KWWx6jksQZhy1nb/come-to-a-recording' },
  { name: 'Booker of the Month', url: 'https://deedireads.com/booker-of-the-month' }
];

function sourceClubNames() {
  return SOURCE_CLUBS.map(function (c) { return c.name; });
}

var FONTS = { display: 'Cormorant Garamond', body: 'EB Garamond' };

var SHEETS = {
  NOMINATIONS: 'Current Nominations',
  VOTES: 'Votes',
  RESULTS: 'Results',
  NOM_HISTORY: 'Nomination History',
  READING: 'Reading History',
  GUIDE: 'Admin Guide'
};

// Header row of each tab (row 3; rows 1-2 are the banner). Read by name, never by position.
var HEADERS = {
  NOMINATIONS: ['Cover', 'Voting month', 'Book title', 'Author', 'Source book club',
    'Source selection month', 'Genre', 'Description', 'Book information link',
    'Voting deadline', 'ISBN (optional)', 'Cover image URL (optional)'],
  VOTES: ['Submission timestamp', 'Member name', 'Voting month', 'First preference',
    'Second preference', 'Third preference', 'Status', 'Response ID'],
  NOM_HISTORY: ['Month', 'Book title', 'Author', 'Source book club', 'Points', 'Won'],
  READING: ['Month', 'Winning book', 'Author', 'Hotel', 'Meeting date']
};

var HEADER_ROW = 3;
var GRID_COLUMNS = ['1st choice', '2nd choice', '3rd choice'];

// Script properties
var PROP = {
  FORM_ID: 'formId',
  NAME_ITEM: 'nameItemId',
  MONTH_ITEM: 'monthItemId',
  GRID_ITEM: 'gridItemId',
  STATE: 'state',            // open | closed | published
  MONTH: 'month',
  DEADLINE: 'deadline',      // ISO instant
  OPENED_AT: 'openedAt',     // ISO instant
  TITLES: 'titles',          // JSON array, grid row order
  TIE_BREAK: 'tieBreak',     // JSON {title, among, at}
  PUBLISHED: 'published',    // JSON snapshot shown on the results page
  SHORT_URL: 'shortFormUrl',
  SHEET_ID: 'spreadsheetId'
};

function props() {
  return PropertiesService.getScriptProperties();
}

function getJson(key, fallback) {
  var v = props().getProperty(key);
  return v ? JSON.parse(v) : fallback;
}

function setJson(key, value) {
  props().setProperty(key, JSON.stringify(value));
}

function ss() {
  var active = SpreadsheetApp.getActive();
  return active || SpreadsheetApp.openById(props().getProperty(PROP.SHEET_ID));
}

function sheet(name) {
  return ss().getSheetByName(name);
}

function formatUk(date, pattern) {
  return Utilities.formatDate(date, 'Europe/London', pattern || "EEEE d MMMM yyyy 'at' HH:mm");
}
