import test from 'node:test';
import assert from 'node:assert/strict';
import { ResearchStore, RESEARCH_KEY } from '../src/state/research-storage.js';
import { TrainingSession } from '../src/state/session.js';
import { LearningStore } from '../src/state/storage.js';
const memory = () => {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
};
const session = (storage: ReturnType<typeof memory>) =>
  new TrainingSession(new LearningStore(storage), new ResearchStore(storage));

test('reload preserves custom starting FEN, moves, orientation, name and undo history', () => {
  const storage = memory();
  const first = session(storage);
  const fen = 'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 7 21';
  first.importPosition(fen);
  first.play('O-O');
  first.play('O-O-O');
  first.researchName = '易位研究';
  first.flipped = true;
  first.persistResearch();
  const next = session(storage);
  assert.equal(next.restoreResearch(), true);
  assert.equal(next.game.fen(), first.game.fen());
  assert.deepEqual(next.game.history(), ['O-O', 'O-O-O']);
  assert.equal(next.researchName, '易位研究');
  assert.equal(next.flipped, true);
  next.undoResearch();
  next.undoResearch();
  assert.equal(next.game.fen(), fen);
});

test('named copies are independent, can be renamed and removed, and survive reload', () => {
  const storage = memory();
  const first = session(storage);
  first.startResearch();
  first.researchName = 'A';
  first.play('e4');
  first.saveResearch();
  first.researchName = 'B';
  first.play('c5');
  first.saveResearch();
  const [b, a] = first.researchStore.saved;
  first.researchStore.rename(a.id, '意大利起点');
  first.restoreResearch(a.position);
  first.play('e5');
  first.persistResearch();
  const next = session(storage);
  assert.equal(next.researchStore.saved.length, 2);
  assert.deepEqual(
    next.researchStore.saved.find((item) => item.id === a.id)?.position.moves,
    ['e4'],
  );
  assert.equal(
    next.researchStore.saved.find((item) => item.id === a.id)?.position.name,
    '意大利起点',
  );
  next.researchStore.remove(b.id);
  assert.equal(session(storage).researchStore.saved.length, 1);
});

test('incomplete manual draft survives reload separately from legal game', () => {
  const storage = memory();
  const first = session(storage);
  first.startResearch();
  first.play('e4');
  first.beginEditing();
  first.editor!.board.clear();
  first.editor!.turn = 'b';
  first.persistResearch();
  const next = session(storage);
  next.restoreResearch();
  assert.equal(next.editor?.fen, '8/8/8/8/8/8/8/8 b - - 0 1');
  assert.deepEqual(next.game.history(), ['e4']);
});

test('corrupt archive is skipped and storage failures are visible without interrupting play', () => {
  const storage = memory();
  const first = session(storage);
  first.startResearch();
  first.saveResearch();
  const data = JSON.parse(storage.getItem(RESEARCH_KEY)!);
  data.saved.push({ id: 'bad', position: { name: 'bad' } });
  data.current = { startFen: 'broken' };
  storage.setItem(RESEARCH_KEY, JSON.stringify(data));
  const restored = new ResearchStore(storage);
  assert.equal(restored.saved.length, 1);
  assert.equal(restored.current, null);
  const blocked = new ResearchStore({
    getItem: () => null,
    setItem() {
      throw new Error('quota');
    },
  });
  blocked.persist();
  assert.equal(blocked.unavailable, true);
});
