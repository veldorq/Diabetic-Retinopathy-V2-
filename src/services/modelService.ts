import * as tf from '@tensorflow/tfjs';
import * as tmImage from '@teachablemachine/image';

export const MODEL_BASE_URL = 'https://teachablemachine.withgoogle.com/models/PkDE4hQbp/';
const MODEL_JSON_URL = `${MODEL_BASE_URL}model.json`;
const METADATA_JSON_URL = `${MODEL_BASE_URL}metadata.json`;

const INDEXEDDB_MODEL_KEY = 'indexeddb://retinascreen-dr-model-v1';
const CACHED_METADATA_KEY = 'retinascreen_model_metadata_v1';

export type ModelSource = 'network' | 'offline-cache';

export interface LoadedScreeningModel {
  model: tmImage.CustomMobileNet;
  metadata: tmImage.Metadata;
  labels: string[];
  source: ModelSource;
  cachedLocally: boolean;
}

async function ensureTfBackend(): Promise<void> {
  try {
    await tf.ready();
  } catch {
    await tf.setBackend('cpu');
    await tf.ready();
  }
}

function readCachedMetadata(): tmImage.Metadata | null {
  try {
    const raw = window.localStorage.getItem(CACHED_METADATA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as tmImage.Metadata;
    if (!Array.isArray(parsed.labels) || parsed.labels.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveCachedMetadata(metadata: tmImage.Metadata): void {
  try {
    window.localStorage.setItem(CACHED_METADATA_KEY, JSON.stringify(metadata));
  } catch {
    // Ignore storage errors silently
  }
}

async function tryLoadFromCache(): Promise<LoadedScreeningModel | null> {
  const metadata = readCachedMetadata();
  if (!metadata) return null;

  try {
    const layersModel = await tf.loadLayersModel(INDEXEDDB_MODEL_KEY);
    const customModel = new tmImage.CustomMobileNet(layersModel, metadata);
    const labels = customModel.getClassLabels();
    if (!labels || labels.length === 0) {
      customModel.dispose();
      return null;
    }
    return {
      model: customModel,
      metadata,
      labels,
      source: 'offline-cache',
      cachedLocally: true,
    };
  } catch {
    return null;
  }
}

async function saveToCache(loaded: tmImage.CustomMobileNet): Promise<boolean> {
  try {
    await loaded.model.save(INDEXEDDB_MODEL_KEY);
    saveCachedMetadata(loaded.getMetadata());
    return true;
  } catch {
    return false;
  }
}

export async function loadScreeningModel(options?: {
  forceRefresh?: boolean;
}): Promise<LoadedScreeningModel> {
  await ensureTfBackend();

  if (!options?.forceRefresh) {
    const cached = await tryLoadFromCache();
    if (cached) {
      return cached;
    }
  }

  let networkError: unknown = null;
  try {
    const model = await tmImage.load(MODEL_JSON_URL, METADATA_JSON_URL);
    const metadata = model.getMetadata();
    const labels = model.getClassLabels();
    const cachedLocally = await saveToCache(model);
    return {
      model,
      metadata,
      labels,
      source: 'network',
      cachedLocally,
    };
  } catch (err) {
    networkError = err;
  }

  // If forced refresh failed while offline, fall back gracefully to existing local cache
  if (options?.forceRefresh) {
    const cached = await tryLoadFromCache();
    if (cached) {
      return cached;
    }
  }

  const reason =
    networkError instanceof Error ? networkError.message : 'Unable to reach model server.';
  const offlineHint = !navigator.onLine
    ? 'No internet connection detected. Connect once to download the screening model for offline use.'
    : `Could not download the screening model (${reason}). Check your connection and try again.`;

  throw new Error(offlineHint);
}

export function formatFriendlyModelTimestamp(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
