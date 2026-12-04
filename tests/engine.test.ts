import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess, DEFAULT_POSITION } from 'chess.js';
import {
  parseInfo,
  assessMove,
  terminalAnalysis,
  variationSan,
} from '../src/engine/evaluation.js';
import { StockfishClient, type EngineWorker } from '../src/engine/client.js';

const position = (score: number) => ({
  fen: DEFAULT_POSITION,
  score: { type: 'cp' as const, value: score },
  depth: 15,
  bestMove: 'e2e4',
  variation: [],
});

test('UCI scores normalize both sides, reject bounds, and preserve mate winner', () => {
  const black = new Chess();
  black.move('e4');
  assert.equal(
    parseInfo('info depth 12 score cp 42 pv e2e4', DEFAULT_POSITION)?.score.value,
    42,
  );
  assert.equal(
    parseInfo('info depth 12 score cp 42 pv e7e5', black.fen())?.score.value,
    -42,
  );
  assert.deepEqual(parseInfo('info depth 12 score mate 3 pv e7e5', black.fen())?.score, {
    type: 'mate',
    value: -3,
    winner: 'b',
  });
  assert.equal(parseInfo('info depth 12 score cp 42 lowerbound', DEFAULT_POSITION), null);
  assert.equal(parseInfo('info depth 12 multipv 2 score cp 42', DEFAULT_POSITION), null);
});

test('loss is measured from the mover perspective, including black errors', () => {
  assert.equal(assessMove(position(30), position(-190), 'w', 'd2d4').label, '严重失误');
  assert.equal(assessMove(position(-30), position(90), 'b', 'c7c5').loss, 120);
  assert.equal(assessMove(position(30), position(90), 'w', 'd2d4').loss, 0);
  assert.equal(assessMove(position(30), position(-190), 'w', 'e2e4').label, '引擎首选');
});

test('terminal positions and SAN conversion handle mate and underpromotion', () => {
  const board = new Chess();
  ['f3', 'e5', 'g4', 'Qh4#'].forEach((m) => board.move(m));
  assert.deepEqual(terminalAnalysis(board.fen())?.score, {
    type: 'mate',
    value: 0,
    winner: 'b',
  });
  assert.deepEqual(terminalAnalysis('7k/8/8/8/8/8/8/K7 w - - 0 1')?.score, {
    type: 'cp',
    value: 0,
  });
  assert.deepEqual(variationSan('7k/P7/8/8/8/8/8/K7 w - - 0 1', ['a7a8n']), ['a8=N']);
});

class WorkerStub implements EngineWorker {
  onmessage: EngineWorker['onmessage'] = null;
  onerror: EngineWorker['onerror'] = null;
  commands: string[] = [];
  stopped = false;
  postMessage(message: string) {
    this.commands.push(message);
  }
  terminate() {
    this.stopped = true;
  }
  emit(data: string) {
    this.onmessage?.({ data } as MessageEvent);
  }
}

test('UCI handshake, exact final score, and cancellation settle pending promises', async () => {
  const worker = new WorkerStub();
  const client = new StockfishClient(worker);
  const ready = client.initialize();
  worker.emit('uciok');
  await Promise.resolve();
  assert.equal(worker.commands.at(-1), 'isready');
  worker.emit('readyok');
  await ready;
  const result = client.analyze(DEFAULT_POSITION);
  worker.emit(
    'info depth 15 score cp 35 pv e2e4 e7e5\ninfo depth 16 score cp 80 lowerbound pv d2d4\nbestmove e2e4',
  );
  assert.equal((await result).score.value, 35);
  const pending = client.analyze(DEFAULT_POSITION);
  client.dispose();
  await assert.rejects(pending, /取消/);
  assert.equal(worker.stopped, true);
});
