// Run with: npm test
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/Logic.js');

const T = ['The Sideways Life of Denny Voss', 'Pachinko', 'Black Bag'];
const DEADLINE = new Date('2026-12-23T23:59:00Z'); // 23:59 UK time (GMT in December)
const ctx = { month: 'January 2027', deadline: DEADLINE, titles: T };
const at = (s) => new Date('2026-12-' + s + 'Z');
const vote = (name, ts, prefs, month = 'January 2027') => ({ name, ts: at(ts), prefs, month });

test('scores 2 / 1 / 0 and ranks by points', () => {
  const votes = [
    vote('Anna', '20T10:00:00', ['Pachinko', 'Black Bag', 'The Sideways Life of Denny Voss']),
    vote('Ben', '20T11:00:00', ['Pachinko', 'The Sideways Life of Denny Voss', 'Black Bag']),
    vote('Cara', '21T09:00:00', ['Black Bag', 'Pachinko', 'The Sideways Life of Denny Voss']),
  ];
  const s = L.classifyVotes(votes, ctx);
  const r = L.tally(votes, s, T);
  assert.deepStrictEqual(r.rows.map((x) => [x.title, x.first, x.second, x.third, x.score, x.rank]), [
    ['Pachinko', 2, 1, 0, 5, 1],
    ['Black Bag', 1, 1, 1, 3, 2],
    ['The Sideways Life of Denny Voss', 0, 1, 2, 1, 3],
  ]);
  assert.strictEqual(r.voters, 3);
  assert.strictEqual(L.winnerOf(r), 'Pachinko');
  assert.strictEqual(r.tie, false);
});

test('only the most recent valid vote per member counts, names matched loosely', () => {
  const votes = [
    vote('Anna Smith', '20T10:00:00', ['Pachinko', 'Black Bag', 'The Sideways Life of Denny Voss']),
    vote('  anna   SMITH ', '22T10:00:00', ['Black Bag', 'Pachinko', 'The Sideways Life of Denny Voss']),
    vote('Anna Smith', '23T10:00:00', ['Black Bag', 'Black Bag', 'Pachinko']), // invalid, ignored
  ];
  const s = L.classifyVotes(votes, ctx);
  assert.deepStrictEqual(s, [L.STATUS.SUPERSEDED, L.STATUS.COUNTED, L.STATUS.INVALID]);
  const r = L.tally(votes, s, T);
  assert.strictEqual(r.voters, 1);
  assert.strictEqual(L.winnerOf(r), 'Black Bag');
});

test('late votes, other months and blank names are not counted', () => {
  const votes = [
    vote('Dev', '24T00:00:30', ['Pachinko', 'Black Bag', 'The Sideways Life of Denny Voss']),
    vote('Eve', '20T10:00:00', ['Pachinko', 'Black Bag', 'The Sideways Life of Denny Voss'], 'December 2026'),
    vote('  ', '20T10:00:00', ['Pachinko', 'Black Bag', 'The Sideways Life of Denny Voss']),
    vote('Fay', '23T23:59:00', ['Pachinko', 'Black Bag', 'The Sideways Life of Denny Voss']), // on the minute: counts
  ];
  assert.deepStrictEqual(L.classifyVotes(votes, ctx),
    [L.STATUS.LATE, L.STATUS.OTHER_MONTH, L.STATUS.INVALID, L.STATUS.COUNTED]);
});

test('a later invalid or late vote does not displace an earlier valid one', () => {
  const votes = [
    vote('Gus', '20T10:00:00', ['Pachinko', 'Black Bag', 'The Sideways Life of Denny Voss']),
    vote('Gus', '24T10:00:00', ['Black Bag', 'Pachinko', 'The Sideways Life of Denny Voss']),
  ];
  assert.deepStrictEqual(L.classifyVotes(votes, ctx), [L.STATUS.COUNTED, L.STATUS.LATE]);
});

test('a tie for first is flagged and settled only by a draw among the tied books', () => {
  const votes = [
    vote('Hal', '20T10:00:00', ['Pachinko', 'Black Bag', 'The Sideways Life of Denny Voss']),
    vote('Ida', '20T11:00:00', ['Black Bag', 'Pachinko', 'The Sideways Life of Denny Voss']),
  ];
  const r = L.tally(votes, L.classifyVotes(votes, ctx), T);
  assert.strictEqual(r.tie, true);
  assert.deepStrictEqual(r.leaders.sort(), ['Black Bag', 'Pachinko']);
  assert.ok(r.rows.filter((x) => x.rank === 1).every((x) => x.tied));
  assert.strictEqual(L.winnerOf(r), null);
  assert.strictEqual(L.winnerOf(r, 'The Sideways Life of Denny Voss'), null);
  assert.strictEqual(L.winnerOf(r, 'Black Bag'), 'Black Bag');
});

test('no votes means no winner and no tie', () => {
  const r = L.tally([], [], T);
  assert.strictEqual(r.voters, 0);
  assert.deepStrictEqual(r.leaders, []);
  assert.strictEqual(L.winnerOf(r), null);
});

test('grid answers convert to preferences', () => {
  const cols = ['1st choice', '2nd choice', '3rd choice'];
  assert.deepStrictEqual(L.prefsFromGrid(['3rd choice', '1st choice', '2nd choice'], T, cols),
    ['Pachinko', 'Black Bag', 'The Sideways Life of Denny Voss']);
  assert.deepStrictEqual(L.prefsFromGrid(['1st choice', null, '2nd choice'], T, cols),
    ['The Sideways Life of Denny Voss', 'Black Bag', null]);
});
