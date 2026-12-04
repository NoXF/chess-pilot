import { parseInfo, terminalAnalysis } from './evaluation.js';
import type { PositionAnalysis } from './types.js';

export interface EngineWorker {
  postMessage(message: string): void;
  terminate(): void;
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

export const SEARCH_TIME_MS = 700;

/** One serial UCI connection. Disposing terminates WASM and rejects pending work. */
export class StockfishClient {
  private receive: ((line: string) => void) | null = null;
  private rejectPending: ((reason: Error) => void) | null = null;
  private disposed = false;

  constructor(private readonly worker: EngineWorker) {
    worker.onmessage = (event) => {
      if (typeof event.data !== 'string') return;
      for (const line of event.data.split(/\r?\n/)) this.receive?.(line.trim());
    };
    worker.onerror = () => this.dispose('引擎加载失败，请重试');
  }

  private exchange<T>(
    commands: string[],
    accept: (line: string) => T | undefined,
    timeout = 15000,
  ): Promise<T> {
    if (this.disposed) return Promise.reject(new Error('引擎已停止'));
    if (this.receive) return Promise.reject(new Error('引擎分析必须串行执行'));
    return new Promise((resolve, reject) => {
      const clear = () => {
        clearTimeout(timer);
        this.receive = null;
        this.rejectPending = null;
      };
      const timer = setTimeout(() => this.dispose('引擎响应超时，请重试'), timeout);
      this.rejectPending = (error) => {
        clear();
        reject(error);
      };
      this.receive = (line) => {
        const value = accept(line);
        if (value !== undefined) {
          clear();
          resolve(value);
        }
      };
      try {
        commands.forEach((command) => this.worker.postMessage(command));
      } catch {
        this.dispose('无法启动引擎，请重试');
      }
    });
  }

  async initialize(): Promise<void> {
    await this.exchange(['uci'], (line) => (line === 'uciok' ? true : undefined), 30000);
    await this.exchange(
      ['setoption name Hash value 16', 'setoption name MultiPV value 1', 'isready'],
      (line) => (line === 'readyok' ? true : undefined),
    );
  }

  async analyze(fen: string): Promise<PositionAnalysis> {
    const terminal = terminalAnalysis(fen);
    if (terminal) return terminal;
    let latest: PositionAnalysis | null = null;
    const result = await this.exchange(
      [`position fen ${fen}`, `go movetime ${SEARCH_TIME_MS}`],
      (line) => {
        const info = parseInfo(line, fen);
        if (info && (!latest || info.depth >= latest.depth)) latest = info;
        if (!line.startsWith('bestmove ')) return undefined;
        const bestMove = line.split(/\s+/)[1];
        return { latest, bestMove };
      },
    );
    if (!result.latest) throw new Error('引擎未返回有效评分，请重试');
    return {
      ...result.latest,
      bestMove: ['(none)', '0000'].includes(result.bestMove) ? null : result.bestMove,
    };
  }

  dispose(message = '分析已取消'): void {
    this.disposed = true;
    this.rejectPending?.(new Error(message));
    this.receive = null;
    this.worker.terminate();
  }
}
