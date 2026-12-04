import { Preferences } from './state/preferences.js';
import { ResearchStore } from './state/research-storage.js';
import { renderEngine } from './ui/engine.js';
import { StockfishClient } from './engine/client.js';
import { AnalysisCoordinator } from './engine/coordinator.js';
import './style.css';
import { TrainingSession } from './state/session.js';
import { LearningStore } from './state/storage.js';
import { bindEvents } from './ui/events.js';
import { renderApp } from './ui/shell.js';

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Missing #app mount point');

// Accessing localStorage itself can throw in privacy-restricted browser contexts.
let storage: Storage | undefined;
try {
  storage = window.localStorage;
} catch {
  /* Fall back to in-memory progress. */
}

const session = new TrainingSession(
  new LearningStore(storage),
  new ResearchStore(storage),
  new Preferences(storage),
);
session.start();
session.restoreResearch();

const analysis = new AnalysisCoordinator(
  () =>
    new StockfishClient(
      new Worker(new URL('engine/stockfish-19-lite-single.js', document.baseURI)),
    ),
);
window.addEventListener('pagehide', () => analysis.dispose());

function paint(): void {
  const panel = root?.querySelector('.engine-panel');
  if (panel) panel.outerHTML = renderEngine(session);
}

function render(): void {
  session.persistResearch();
  analysis.sync(session, paint);
  if (root) root.innerHTML = renderApp(session);
}

bindEvents(root, session, render);
render();
