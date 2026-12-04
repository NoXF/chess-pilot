import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess, DEFAULT_POSITION } from 'chess.js';
import { TrainingSession } from '../src/state/session.js';
import { LearningStore } from '../src/state/storage.js';
import { PositionEditor, validatePosition, lichessUrl } from '../src/state/research.js';
const createSession = () =>
  new TrainingSession(new LearningStore({ getItem: () => null, setItem() {} }));

test('free research allows both sides, undo, and leaves learning statistics alone', () => {
  const session = createSession();
  session.startResearch();
  session.play('e4');
  session.play('c5');
  assert.deepEqual(session.game.history(), ['e4', 'c5']);
  assert.equal(session.stats.attempts, 0);
  session.undoResearch();
  assert.deepEqual(session.game.history(), ['e4']);
  session.selectOpening('italian');
  assert.equal(session.freeMode, false);
  session.play('e4');
  assert.deepEqual(session.game.history(), ['e4', 'e5']);
});

test('training move assessment excludes automatic reply and retains hypothetical rejected move', () => {
  const session = createSession();
  session.start();
  session.play('e4');
  assert.equal(new Chess(session.lastAttempt!.afterFen).turn(), 'b');
  assert.equal(session.game.turn(), 'w');
  const fen = session.game.fen();
  session.play('a3');
  assert.equal(session.lastAttempt?.accepted, false);
  assert.equal(session.game.fen(), fen);
  assert.notEqual(session.lastAttempt?.afterFen, fen);
});

test('invalid imports preserve position; valid imports retain all FEN fields', () => {
  const session = createSession();
  const fen = session.game.fen();
  assert.equal(session.importPosition('invalid'), false);
  assert.equal(session.game.fen(), fen);
  const custom = 'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 7 21';
  assert.equal(session.importPosition(custom), true);
  assert.equal(session.game.fen(), custom);
  assert.ok(validatePosition('8/8/8/8/8/8/4k3/4K3 w - - 0 1'));
  assert.ok(validatePosition('7k/8/8/8/8/8/8/K7 w K - 0 1'));
});

test('editor relocates a king, rejects incomplete draft, and emits a matching explorer URL', () => {
  const editor = new PositionEditor(DEFAULT_POSITION);
  editor.board.clear();
  assert.ok(validatePosition(editor.fen));
  editor.piece = { color: 'w', type: 'k' };
  editor.place('a1');
  editor.place('b1');
  editor.piece = { color: 'b', type: 'k' };
  editor.place('h8');
  assert.equal(editor.board.get('a1'), undefined);
  assert.equal(validatePosition(editor.fen), null);
  const link = new URL(lichessUrl(editor.fen));
  assert.equal(link.hash, '#explorer');
  assert.equal(
    decodeURIComponent(link.pathname.split('/standard/')[1]).replaceAll('_', ' '),
    editor.fen,
  );
});
