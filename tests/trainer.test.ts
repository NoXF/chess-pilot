import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { openings, traps } from '../src/domain/openings.js';
import {
  classify,
  nextReview,
  validateLibrary,
  positionKey,
} from '../src/domain/trainer.js';
test('all 15 variations are legal and both trap continuations end in checkmate', () =>
  assert.equal(validateLibrary(), true));
test('book move classification leaves board untouched', () => {
  const c = new Chess(),
    fen = c.fen();
  assert.equal(classify(c, 'e4', openings[0], 'e4').kind, 'book');
  assert.equal(c.fen(), fen);
});
test('legal deviations are not called blunders', () => {
  assert.equal(classify(new Chess(), 'd4', openings[0], 'e4').kind, 'deviation');
});
test('illegal moves do not affect board', () => {
  const c = new Chess(),
    fen = c.fen();
  assert.equal(classify(c, { from: 'e2', to: 'e5' }, openings[0], 'e4').kind, 'illegal');
  assert.equal(c.fen(), fen);
});
test('traps are matched by position for both colors', () => {
  for (const t of traps) {
    const c = new Chess();
    t.setup.forEach((m) => c.move(m));
    const fen = c.fen();
    assert.equal(
      classify(c, t.bad, openings.find((o) => o.id === t.opening)!, t.safe).kind,
      'trap',
    );
    assert.equal(c.fen(), fen);
    assert.equal(
      classify(c, t.safe, openings.find((o) => o.id === t.opening)!, t.safe).kind,
      'book',
    );
  }
});
test('each training line alternates and completes with both sides', () => {
  for (const o of openings)
    for (const l of o.lines) {
      const c = new Chess();
      for (const san of l.moves) {
        if (c.turn() === o.side) assert.equal(classify(c, san, o, san).kind, 'book');
        c.move(san);
      }
      assert.equal(c.history().length, l.moves.length);
    }
});
test('alternate book lines are recognized', () => {
  const c = new Chess();
  'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6'.split(' ').forEach((m) => c.move(m));
  assert.match(classify(c, 'd4', openings[0], 'd3').title, /另一条/);
});
test('review schedule grows, caps and resets on error', () => {
  const now = 100;
  let r = nextReview(undefined, true, now);
  assert.equal(r.due, now + 86400000);
  r = nextReview(r, true, now);
  assert.equal(r.days, 2);
  assert.equal(nextReview({ days: 20 }, true, now).days, 30);
  assert.equal(nextReview(r, false, now).due, now + 600000);
});
test('position keys ignore move counters', () =>
  assert.equal(
    positionKey(new Chess().fen()),
    positionKey(new Chess().fen().replace('0 1', '12 40')),
  ));
