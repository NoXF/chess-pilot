import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { TrainingSession } from '../src/state/session.js';
import { LearningStore } from '../src/state/storage.js';
import { ResearchStore, RESEARCH_KEY } from '../src/state/research-storage.js';
import { ResearchTree } from '../src/state/research-tree.js';
import { renderReplay } from '../src/ui/replay.js';

function setup() {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  const create = () =>
    new TrainingSession(new LearningStore(storage), new ResearchStore(storage));
  const session = create();
  session.startResearch();
  return { session, create, storage };
}

test('replay preserves original continuation, branches, and reuses existing moves', () => {
  const { session } = setup();
  ['e4', 'e5', 'Nf3'].forEach((move) => session.play(move));
  const original = session.game.fen();
  session.seekResearch(1);
  const revision = session.analysisRevision;
  assert.deepEqual(session.game.history(), ['e4']);
  assert.equal(session.lastAttempt?.san, 'e4');
  session.play('c5');
  session.play('Nf3');
  assert.deepEqual(session.researchTree.children(1), [2, 4]);
  session.seekResearch(3);
  assert.equal(session.game.fen(), original);
  assert.ok(session.analysisRevision > revision);
  session.seekResearch(1);
  session.play('e5');
  assert.equal(session.researchTree.cursor, 2);
  assert.equal(session.researchTree.nodes.length, 5);
  session.undoResearch();
  assert.equal(session.researchTree.cursor, 1);
  assert.equal(session.researchTree.nodes.length, 5);
  assert.equal(session.stats.attempts, 0);
});

test('all variations and selected historical node survive reload and named save', () => {
  const { session, create } = setup();
  ['e4', 'e5', 'Nf3'].forEach((move) => session.play(move));
  session.seekResearch(1);
  session.play('c5');
  session.seekResearch(1);
  session.saveResearch();
  const restored = create();
  restored.restoreResearch();
  assert.equal(restored.researchTree.cursor, 1);
  assert.equal(restored.researchTree.nodes.length, 4);
  restored.seekResearch(4);
  assert.deepEqual(restored.game.history(), ['e4', 'c5']);
  restored.restoreResearch(restored.researchStore.saved[0].position);
  assert.equal(restored.researchTree.cursor, 1);
  assert.equal(restored.researchTree.nodes.length, 4);
});

test('old linear saves migrate; invalid trees are rejected', () => {
  const { session, storage, create } = setup();
  session.play('e4');
  session.persistResearch();
  const data = JSON.parse(storage.getItem(RESEARCH_KEY)!);
  delete data.current.tree;
  storage.setItem(RESEARCH_KEY, JSON.stringify(data));
  const legacy = create();
  legacy.restoreResearch();
  assert.equal(legacy.researchTree.cursor, 1);
  assert.throws(() =>
    ResearchTree.restore(new Chess().fen(), {
      nodes: [{ parent: 1, san: 'e4' }],
      cursor: 1,
    }),
  );
  assert.throws(() =>
    ResearchTree.restore(new Chess().fen(), {
      nodes: [{ parent: 0, san: 'e5' }],
      cursor: 1,
    }),
  );
});

test('custom black-to-move start retains move counters, rights, and correct replay labels', () => {
  const { session } = setup();
  const fen = 'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 7 21';
  session.importPosition(fen);
  session.play('O-O');
  session.play('O-O-O');
  assert.match(renderReplay(session), /21… O-O/);
  assert.match(renderReplay(session), /22\. O-O-O/);
  session.seekResearch(0);
  assert.equal(session.game.fen(), fen);
  assert.equal(session.lastAttempt, null);
  session.seekResearch(2);
  assert.deepEqual(session.game.history(), ['O-O', 'O-O-O']);
});

test('deleting a variation preserves siblings and descendants, remaps cursor and supports undo', () => {
  const { session, create } = setup();
  ['e4', 'e5', 'Nf3'].forEach((move) => session.play(move));
  session.seekResearch(1);
  session.play('c5');
  session.play('Nf3');
  session.seekResearch(3);
  session.play('Nc6');
  const fen = session.game.fen();
  session.deleteResearchVariation(4);
  assert.equal(session.game.fen(), fen);
  assert.equal(session.researchTree.nodes.length, 4);
  assert.deepEqual(session.researchTree.children(1), [2]);
  session.persistResearch();
  const restored = create();
  restored.restoreResearch();
  assert.equal(restored.game.fen(), fen);
  assert.equal(restored.researchTree.nodes.length, 4);
  session.undoVariationDeletion();
  assert.equal(session.researchTree.nodes.length, 6);
  session.seekResearch(5);
  session.deleteResearchVariation(4);
  assert.deepEqual(session.game.history(), ['e4']);
  session.undoVariationDeletion();
  assert.deepEqual(session.game.history(), ['e4', 'c5', 'Nf3']);
  session.deleteResearchVariation(0);
  assert.equal(session.researchTree.nodes.length, 6);
});
