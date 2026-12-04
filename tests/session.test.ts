import test from 'node:test';
import assert from 'node:assert/strict';
import { openings } from '../src/domain/openings.js';
import { TrainingSession } from '../src/state/session.js';
import { LearningStore, STORAGE_KEY, parseStats } from '../src/state/storage.js';
import type { StoragePort } from '../src/state/storage.js';

class MemoryStorage implements StoragePort {
  private values = new Map<string, string>();
  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

function createSession(storage = new MemoryStorage()): TrainingSession {
  const session = new TrainingSession(new LearningStore(storage));
  session.start();
  return session;
}

test('black training opens with the white reply and switches the board orientation', () => {
  const session = createSession();
  session.selectSide('b');
  assert.equal(session.flipped, true);
  assert.deepEqual(session.game.history(), ['e4']);
  session.play('c6');
  assert.deepEqual(session.game.history(), ['e4', 'c6', 'd4']);
  assert.equal(session.expected, 'd5');
});

test('every course completes and a finished session rejects extra attempts', () => {
  for (const opening of openings) {
    opening.lines.forEach((line, index) => {
      const session = createSession();
      session.selectOpening(opening.id, index);
      for (let step = 0; step < line.moves.length && !session.done; step++) {
        assert.ok(session.expected);
        session.play(session.expected);
      }
      assert.equal(session.done, true, `${opening.id}: ${line.name}`);
      assert.deepEqual(session.game.history(), line.moves);
      assert.equal(session.stats.sessions, 1);
      const attempts = session.stats.attempts;
      session.play('a3');
      assert.equal(session.stats.attempts, attempts);
      assert.equal(session.stats.sessions, 1);
    });
  }
});

test('a trap records the unchanged position once and review restores it', () => {
  const storage = new MemoryStorage();
  const session = createSession(storage);
  session.startTrap('caro-mate');
  const fen = session.game.fen();
  session.play('Ngf6');
  session.play('Ngf6');
  assert.equal(session.feedback?.kind, 'trap');
  assert.equal(session.game.fen(), fen);
  assert.equal(session.stats.mistakes.length, 1);

  const restored = createSession(storage);
  restored.startReview(0);
  assert.equal(restored.game.fen(), fen);
  assert.equal(restored.mode, 'test');
  restored.play('e6');
  assert.equal(restored.done, true);
  assert.equal(restored.stats.reviews[restored.reviewItem!.id].days, 1);
  restored.restart();
  assert.equal(restored.game.fen(), fen);
  assert.equal(restored.done, false);
});

test('switching course leaves a review and restores normal opponent replies', () => {
  const session = createSession();
  session.play('d4');
  session.startReview(0);
  session.selectOpening('sicilian', 1);
  assert.equal(session.reviewItem, null);
  assert.equal(session.trap, null);
  assert.equal(session.side, 'b');
  session.play('c5');
  assert.deepEqual(session.game.history(), ['e4', 'c5', 'Nf3']);
});

test('failed course schedules a short retry; correct course schedules a day', () => {
  const session = createSession();
  session.play('d4');
  while (!session.done) session.play(session.expected!);
  const id = 'italian:0:line';
  assert.equal(session.stats.reviews[id].days, 0);
  session.restart();
  while (!session.done) session.play(session.expected!);
  assert.equal(session.stats.reviews[id].days, 1);
});

test('existing browser progress is restored using the original storage key', () => {
  const storage = new MemoryStorage();
  storage.setItem(
    STORAGE_KEY,
    JSON.stringify({ attempts: 12, correct: 9, sessions: 2, reviews: {}, mistakes: [] }),
  );
  const session = createSession(storage);
  assert.equal(session.stats.attempts, 12);
  assert.equal(session.stats.correct, 9);
  assert.equal(session.stats.sessions, 2);
  session.play('e4');
  assert.equal(createSession(storage).stats.attempts, 13);
});

test('corrupt storage is discarded safely without losing valid counters', () => {
  assert.equal(parseStats('{broken').attempts, 0);
  const stats = parseStats(
    JSON.stringify({
      attempts: 5,
      correct: 12,
      sessions: 2,
      reviews: { bad: { days: 'x' } },
      mistakes: [{ fen: 'invalid' }],
    }),
  );
  assert.equal(stats.correct, 5);
  assert.equal(stats.sessions, 2);
  assert.deepEqual(stats.mistakes, []);
  assert.deepEqual(stats.reviews, {});
});

test('unavailable storage keeps training usable in memory', () => {
  const store = new LearningStore({
    getItem() {
      throw new Error('denied');
    },
    setItem() {
      throw new Error('quota');
    },
  });
  const session = new TrainingSession(store);
  session.start();
  session.play('e4');
  assert.equal(store.unavailable, true);
  assert.equal(session.stats.correct, 1);
});
