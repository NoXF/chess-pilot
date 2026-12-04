import type { StoragePort } from './storage.js';

const PREFERENCES_KEY = 'chess-pilot-preferences-v1';

/** Display preferences are independent of training records and research archives. */
export class Preferences {
  engineEnabled = true;
  constructor(private readonly storage?: StoragePort) {
    try {
      const value = JSON.parse(storage?.getItem(PREFERENCES_KEY) ?? 'null');
      if (typeof value?.engineEnabled === 'boolean')
        this.engineEnabled = value.engineEnabled;
    } catch {
      /* Invalid or unavailable storage keeps the default. */
    }
  }
  setEngineEnabled(enabled: boolean): void {
    this.engineEnabled = enabled;
    try {
      this.storage?.setItem(PREFERENCES_KEY, JSON.stringify({ engineEnabled: enabled }));
    } catch {
      /* The switch still works for this session if storage is unavailable. */
    }
  }
}
