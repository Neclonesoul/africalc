import type { AngleMode, DisplayMode } from '../math/types';

export type Theme = 'midnight' | 'phosphor' | 'amber' | 'daylight';
export interface AppSettings {
  theme: Theme; angleMode: AngleMode; displayMode: DisplayMode; precision: number;
  grouping: boolean; haptic: boolean; sound: boolean; vatRate: string; persistVariables: boolean; bootSeen: boolean;
}
export interface HistoryItem { id: string; expression: string; result: string; exact?: string; timestamp: string; mode: string; favourite: boolean }
export interface MemoryItem { id: string; name: string; expression: string; result: string }
export interface SavedState { settings: AppSettings; history: HistoryItem[]; memories: MemoryItem[]; variables: Record<string, string> }

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: 'midnight', angleMode: 'deg', displayMode: 'smart', precision: 16, grouping: false,
  haptic: true, sound: false, vatRate: '15', persistVariables: false, bootSeen: false
};
