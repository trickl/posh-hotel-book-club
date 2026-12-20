// Renders src/Page.html with sample data into preview/*.html for a local look.
const fs = require('fs');
const page = fs.readFileSync(__dirname + '/../src/Page.html', 'utf8');
const noms = [
  { title: 'The Sideways Life of Denny Voss', author: 'Holly Kennedy', genre: 'Contemporary fiction, mystery', club: 'The Gloss Book Club', sourceMonth: 'January 2027', description: 'An unconventional murder mystery following a man with a developmental disability.', link: 'https://theglossbookclub.com/book/the-sideways-life-of-denny-voss/', cover: '' },
  { title: 'Pachinko', author: 'Min Jin Lee', genre: 'Historical fiction', club: 'BBC Radio 4 Bookclub', sourceMonth: 'January 2027', description: 'A sweeping saga of four generations of a Korean family.', link: 'https://books.google.com/books?vid=ISBN9781786691378', cover: 'https://covers.openlibrary.org/b/isbn/9781786691378-L.jpg' },
  { title: 'Black Bag', author: 'Luke Kennard', genre: 'Contemporary literary fiction and satire', club: 'Booker of the Month', sourceMonth: 'January 2027', description: 'A broke, out-of-work actor signs up for a university experiment.', link: 'https://thebookerprizes.com/the-booker-library/books/black-bag', cover: '' },
];
const books = [
  { ...noms[1], first: 4, second: 2, third: 1, score: 10, rank: 1, tied: false },
  { ...noms[2], first: 2, second: 3, third: 2, score: 7, rank: 2, tied: false },
  { ...noms[0], first: 1, second: 2, third: 4, score: 4, rank: 3, tied: false },
];
const result = { month: 'January 2027', books, winner: 'Pachinko', voters: 7, tieBreak: null };
const sources = [{ name: 'The Gloss Book Club', url: 'https://theglossbookclub.com/book/' }, { name: 'BBC Radio 4 Bookclub', url: 'https://www.bbc.co.uk/' }, { name: 'Booker of the Month', url: 'https://deedireads.com/booker-of-the-month' }];
const base = { sources, club: 'The Posh Hotel Book Club', month: 'January 2027', deadline: 'Wednesday 23 December 2026 at 23:59', votingUrl: 'https://forms.gle/example', reading: [{ month: 'January 2027', title: 'Pachinko', author: 'Min Jin Lee', hotel: 'The Savoy', date: 'Thursday 14 January 2027' }], archive: [{ month: 'January 2027', books: books.map(b => ({ title: b.title, author: b.author, points: b.score, won: b.title === 'Pachinko' })) }] };
const write = (name, d) => fs.writeFileSync(__dirname + '/' + name, page.replace('<?!= payload ?>', JSON.stringify(d)));
write('open.html', { ...base, state: 'open', nominations: noms, result: null, reading: [], archive: [] });
write('published.html', { ...base, state: 'published', nominations: [], result });
