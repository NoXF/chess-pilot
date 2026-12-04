import test from 'node:test';
import assert from 'node:assert/strict';
import { TrainingSession } from '../src/state/session.js';
import { LearningStore } from '../src/state/storage.js';
import { Preferences } from '../src/state/preferences.js';
import { StockfishClient } from '../src/engine/client.js';
import { AnalysisCoordinator } from '../src/engine/coordinator.js';
import { renderEngine } from '../src/ui/engine.js';
import type { PositionAnalysis } from '../src/engine/types.js';

const position = (fen: string): PositionAnalysis => ({
  fen,
  score: { type: 'cp', value: 30 },
  depth: 15,
  bestMove: 'e2e4',
  variation: ['e2e4'],
});
class DeferredEngine extends StockfishClient {
  stopped = false;
  requested: string[] = [];
  resolve: ((value: PositionAnalysis) => void) | undefined;
  constructor() {
    super({ postMessage() {}, terminate() {}, onmessage: null, onerror: null });
  }
  override async initialize() {}
  override analyze(fen: string): Promise<PositionAnalysis> {
    this.requested.push(fen);
    return new Promise((resolve) => {
      this.resolve = resolve;
    });
  }
  override dispose() {
    this.stopped = true;
  }
}

test('disabled engine starts no worker; cancellation ignores stale result and reenable analyzes current board', async () => {
  const session = new TrainingSession(new LearningStore());
  session.startResearch();
  const clients: DeferredEngine[] = [];
  const coordinator = new AnalysisCoordinator(() => {
    const client = new DeferredEngine();
    clients.push(client);
    return client;
  });
  let updates = 0;
  const sync = () => coordinator.sync(session, () => updates++);
  session.toggleEngine();
  sync();
  assert.equal(clients.length, 0);
  session.toggleEngine();
  sync();
  await Promise.resolve();
  const oldFen = session.game.fen();
  assert.equal(clients.length, 1);
  session.toggleEngine();
  sync();
  assert.equal(clients[0].stopped, true);
  clients[0].resolve!(position(oldFen));
  await Promise.resolve();
  assert.equal(session.analysis.status, 'disabled');
  assert.equal(updates, 0);
  session.importPosition('7k/5Q2/6K1/8/8/8/8/8 w - - 0 1');
  sync();
  assert.equal(clients.length, 1);
  session.toggleEngine();
  sync();
  await Promise.resolve();
  assert.equal(clients[1].requested[0], session.game.fen());
  clients[1].resolve!(position(session.game.fen()));
  await Promise.resolve();
  assert.equal(session.analysis.status, 'ready');
  assert.equal(updates, 1);
  coordinator.dispose();
});

test('switch hides evaluation and persists separately without altering research or training', () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  const session = new TrainingSession(
    new LearningStore(storage),
    undefined,
    new Preferences(storage),
  );
  session.startResearch();
  session.play('e4');
  const fen = session.game.fen();
  const tree = session.researchTree.snapshot();
  session.analysis = { status: 'ready', current: position(fen) };
  session.toggleEngine();
  assert.doesNotMatch(renderEngine(session), /当前棋盘|当前黑方推荐|\+0.30/);
  assert.match(renderEngine(session), /aria-checked="false"/);
  assert.equal(new Preferences(storage).engineEnabled, false);
  assert.equal(session.game.fen(), fen);
  assert.deepEqual(session.researchTree.snapshot(), tree);
  assert.equal(session.stats.attempts, 0);
  assert.equal(
    new Preferences({
      getItem() {
        throw Error();
      },
      setItem() {
        throw Error();
      },
    }).engineEnabled,
    true,
  );
});
