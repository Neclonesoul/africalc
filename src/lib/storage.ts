import { DEFAULT_APP_SETTINGS, type AppSettings, type HistoryItem, type MemoryItem, type SavedState } from './models';

const KEY = 'africalc:v1';
const MAX_HISTORY = 500;

export function loadState(): SavedState {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<SavedState>;
    return {
      settings: { ...DEFAULT_APP_SETTINGS, ...(stored.settings || {}) },
      history: Array.isArray(stored.history) ? stored.history.slice(0, MAX_HISTORY) : [],
      memories: Array.isArray(stored.memories) ? stored.memories.slice(0, 50) : [],
      variables: stored.variables && typeof stored.variables === 'object' ? stored.variables : {}
    };
  } catch { return { settings: { ...DEFAULT_APP_SETTINGS }, history: [], memories: [], variables: {} }; }
}

export const saveState = (state: SavedState): void => {
  try { localStorage.setItem(KEY, JSON.stringify({ ...state, history: state.history.slice(0, MAX_HISTORY) })); } catch { /* calculator remains usable */ }
};
export const newId = (): string => crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const addHistory = (history: HistoryItem[], item: Omit<HistoryItem, 'id' | 'timestamp' | 'favourite'>): HistoryItem[] => [
  { ...item, id: newId(), timestamp: new Date().toISOString(), favourite: false }, ...history
].slice(0, MAX_HISTORY);
export const updateSettings = (settings: AppSettings, patch: Partial<AppSettings>): AppSettings => ({ ...settings, ...patch });
export const emptyMemory = (): MemoryItem[] => [];
