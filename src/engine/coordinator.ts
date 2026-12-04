import type { TrainingSession } from '../state/session.js';
import { StockfishClient } from './client.js';
import { assessMove } from './evaluation.js';
import type { AnalysisState } from './types.js';

/** A changed training revision invalidates the entire job, including late worker replies. */
export class AnalysisCoordinator {
  private revision = -1;
  private generation = 0;
  private client: StockfishClient | null = null;

  constructor(private readonly createClient: () => StockfishClient) {}

  sync(session: TrainingSession, onUpdate: () => void): void {
    if (this.revision === session.analysisRevision) return;
    this.revision = session.analysisRevision;
    const generation = ++this.generation;
    this.client?.dispose();
    this.client = null;
    session.analysis = { status: session.engineEnabled ? 'loading' : 'disabled' };
    if (!session.engineEnabled) return;
    if (session.editor) return;
    const fen = session.game.fen();
    const attempt = session.lastAttempt;
    const publish = (state: AnalysisState) => {
      if (generation !== this.generation) return;
      session.analysis = state;
      onUpdate();
    };
    void (async () => {
      try {
        const client = this.createClient();
        this.client = client;
        await client.initialize();
        let move: AnalysisState['move'];
        if (attempt) {
          const before = await client.analyze(attempt.beforeFen);
          const after = await client.analyze(attempt.afterFen);
          move = {
            attempt,
            before,
            after,
            assessment: assessMove(before, after, attempt.mover, attempt.uci),
          };
        }
        const current =
          move && fen === move.after.fen
            ? move.after
            : move && fen === move.before.fen
              ? move.before
              : await client.analyze(fen);
        publish({ status: 'ready', current, move });
      } catch {
        publish({
          status: 'error',
          error: 'Stockfish 暂时不可用，课程训练仍可继续。请检查资源加载后重试。',
        });
      }
    })();
  }

  dispose(): void {
    this.generation++;
    this.client?.dispose();
  }
}
