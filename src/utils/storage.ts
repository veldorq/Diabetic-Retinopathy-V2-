import type { LabelMapping, ScreeningLogEntry } from './screeningLogic';

const LOG_STORAGE_KEY = 'retinascreen_offline_log_v1';
const LABEL_MAPPING_KEY = 'retinascreen_label_mapping_v1';

export function readScreeningLog(): ScreeningLogEntry[] {
  try {
    const raw = window.localStorage.getItem(LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ScreeningLogEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.timestampIso === 'string' &&
        typeof item.topClass === 'string' &&
        Array.isArray(item.predictions)
    );
  } catch {
    return [];
  }
}

export function saveScreeningLog(entries: ScreeningLogEntry[]): boolean {
  try {
    window.localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function readSavedLabelMapping(): LabelMapping | null {
  try {
    const raw = window.localStorage.getItem(LABEL_MAPPING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    return parsed as LabelMapping;
  } catch {
    return null;
  }
}

export function saveLabelMapping(mapping: LabelMapping): void {
  try {
    window.localStorage.setItem(LABEL_MAPPING_KEY, JSON.stringify(mapping));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
