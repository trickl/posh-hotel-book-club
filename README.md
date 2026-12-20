# The Posh Hotel Book Club

A monthly ranked-choice vote for a private book club, built from a Google Form, a Google Sheet
and Apps Script. Each month three books are nominated from the selections of our source clubs.
Members rank them, and the winner becomes the month's book.

| | |
|---|---|
| **Vote** (permanent link, no Google account needed) | https://forms.gle/AksPbQfMhb9mxciX8 |
| **Results** (read-only, for members) | https://trickl.github.io/posh-hotel-book-club/ |
| Results, served by Apps Script | https://script.google.com/macros/s/AKfycbzVIQRnEb0bDQBkPxEuRt8hp9X1Qmg9A7zG2bmd-9t4zCsj7-j9ys5--MsQYy09Oix5/exec |

The administrative spreadsheet and the individual ballots are private to the club secretary's
Google account. They are not in this repository.

## Source book clubs

1. [The Gloss Book Club](https://theglossbookclub.com/book/)
2. [BBC Radio 4 Bookclub](https://www.bbc.co.uk/programmes/articles/5KrxVxk6KWWx6jksQZhy1nb/come-to-a-recording)
3. [Booker of the Month](https://deedireads.com/booker-of-the-month)

The list lives in `SOURCE_CLUBS` in [`src/Config.js`](src/Config.js). The sheet's dropdown, the
form wording, the Admin Guide and the results page all follow it.

## How the vote works

- **Ballot:** members give each book a different place: 1st, 2nd and 3rd. The form refuses a
  ballot that repeats a place.
- **Scoring:** 2 points for a first preference, 1 for a second, 0 for a third.
- **One vote each:** only a member's most recent valid ballot for the month counts. Names are
  matched ignoring case and spacing. Late, incomplete and superseded ballots stay on the Votes tab,
  marked, but are not counted.
- **Ties:** a tie for first is flagged, and the secretary draws the winner at random from the
  menu. The draw is recorded.
- **Privacy:** members see only published totals, past winners and the current nominations. The
  results page never reads the ballots or the count before it is published.

## Each month (the secretary)

1. On **Current Nominations**, type over the three rows: voting month (e.g. `February 2027`),
   title, author, source club, source month, genre, description, link and deadline (UK time).
   Covers are found automatically.
2. Choose **❦ Book Club ▸ Open voting for these nominations**. The same form is rewritten with the
   new books and reopened, and it closes itself at the deadline.
3. Share the usual voting and results links.
4. At the deadline, voting closes by itself. A clear winner is published to the results page and
   recorded in **Nomination History** and **Reading History**. If there's a tie, choose
   **❦ Book Club ▸ Draw tie-break**.
5. Add the hotel and meeting date on **Reading History**.

## The code

| Path | What it does |
|---|---|
| `src/Logic.js` | Pure voting logic: valid ballots, latest-vote-counts, tally, ranking, ties |
| `src/Setup.js`, `src/Style.js` | Builds and styles the tabs (cream, burgundy, dark green, muted gold) |
| `src/Form.js` | The one permanent form, rewritten in place each month; finds covers |
| `src/Votes.js` | Records each submission the moment it arrives, then recounts |
| `src/Cycle.js` | Opens voting, closes at the deadline, tie-break draw, publishing, history |
| `src/Results.js`, `src/Menu.js` | The Results tab, the ❦ Book Club menu, the Admin Guide tab |
| `src/Web.js`, `src/Page.html` | The members' results page and its public JSON feed |
| `docs/` | The GitHub Pages copy of the results page (built by `npm run pages`) |
| `art/` | The form's header artwork (`header.png`, rendered from `header.html`) |
| `test/logic.test.js` | Tests of the voting logic (`npm test`) |
| `test/Rehearsal.gs.js` | An end-to-end rehearsal to paste into Apps Script: closes, ties, draws, cleans up |

### The form's look

Google Forms' theme isn't scriptable, so it was set once in the form editor (Customize theme):
header image `https://trickl.github.io/posh-hotel-book-club/share.png`, colour `#6B1F2C` with the
lightest background, Playfair Display 24 for the header, EB Garamond 15 for questions and 12 for
text. The form is rewritten in place each month, so the theme stays.

### Working on it

```bash
npm install
```

```bash
npm test
```

```bash
npx clasp login
```

```bash
npx clasp clone 1IvsqPqXKlhgLhoUeptC7691BV_UhM3krb5YCQRl3hTvCW-JNmnNJQ0SG --rootDir src
```

```bash
npm run push
```

After `clasp clone`, restore `src/` from git: the clone overwrites `src/appsscript.json`.
`.clasp.json` is kept out of the repository. After changing the results page, run
`npm run pages`, then redeploy the existing web app deployment so its link stays the same:

```bash
npx clasp update-deployment AKfycbzVIQRnEb0bDQBkPxEuRt8hp9X1Qmg9A7zG2bmd-9t4zCsj7-j9ys5--MsQYy09Oix5
```
