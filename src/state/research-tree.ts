import { Chess } from 'chess.js';

export interface ResearchNode {
  parent: number;
  san: string;
}
export interface ResearchTreeData {
  nodes: ResearchNode[];
  cursor: number;
}

/** Node 0 is the starting position. Children retain insertion order: first is original. */
export class ResearchTree {
  nodes: ResearchNode[] = [];
  cursor = 0;
  constructor(readonly startFen: string) {}

  static fromGame(game: Chess): ResearchTree {
    const history = game.history({ verbose: true });
    const tree = new ResearchTree(history[0]?.before ?? game.fen());
    for (const move of history) tree.add(move.san);
    return tree;
  }

  static restore(startFen: string, data: ResearchTreeData): ResearchTree {
    if (
      !data ||
      !Array.isArray(data.nodes) ||
      !Number.isInteger(data.cursor) ||
      data.cursor < 0 ||
      data.cursor > data.nodes.length
    )
      throw new Error('Invalid tree');
    const tree = new ResearchTree(startFen);
    // Parents must precede children, excluding cycles and dangling references.
    const positions = [startFen];
    for (const [index, node] of data.nodes.entries()) {
      if (
        !node ||
        !Number.isInteger(node.parent) ||
        node.parent < 0 ||
        node.parent > index ||
        typeof node.san !== 'string'
      )
        throw new Error('Invalid node');
      const board = new Chess(positions[node.parent]);
      const move = board.move(node.san);
      tree.nodes.push({ parent: node.parent, san: move.san });
      positions.push(board.fen());
    }
    tree.cursor = data.cursor;
    return tree;
  }

  children(id: number): number[] {
    return this.nodes.flatMap((node, index) => (node.parent === id ? [index + 1] : []));
  }
  parent(id = this.cursor): number {
    return this.nodes[id - 1]?.parent ?? 0;
  }
  boardAt(id = this.cursor): Chess {
    if (!Number.isInteger(id) || id < 0 || id > this.nodes.length)
      throw new Error('Unknown node');
    const path: string[] = [];
    for (let current = id; current; current = this.parent(current))
      path.push(this.nodes[current - 1].san);
    const board = new Chess(this.startFen);
    path.reverse().forEach((move) => board.move(move));
    return board;
  }
  add(san: string): void {
    const existing = this.children(this.cursor).find(
      (id) => this.nodes[id - 1].san === san,
    );
    if (existing) {
      this.cursor = existing;
      return;
    }
    this.nodes.push({ parent: this.cursor, san });
    this.cursor = this.nodes.length;
  }
  /** Remove one move and its descendants, preserving every sibling and remapping IDs. */
  remove(id: number): boolean {
    if (!Number.isInteger(id) || id < 1 || id > this.nodes.length) return false;
    const removed = new Set<number>([id]);
    const remap = new Map<number, number>([[0, 0]]);
    const kept: ResearchNode[] = [];
    const fallback = this.parent(id);
    this.nodes.forEach((node, index) => {
      const oldId = index + 1;
      if (removed.has(node.parent)) removed.add(oldId);
      if (removed.has(oldId)) return;
      kept.push({ parent: remap.get(node.parent)!, san: node.san });
      remap.set(oldId, kept.length);
    });
    this.cursor = remap.get(removed.has(this.cursor) ? fallback : this.cursor)!;
    this.nodes = kept;
    return true;
  }

  snapshot(): ResearchTreeData {
    return { nodes: this.nodes.map((node) => ({ ...node })), cursor: this.cursor };
  }
}
