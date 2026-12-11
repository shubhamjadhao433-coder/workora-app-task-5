import type { City } from './cities';
import { forecastUrl, parseForecast, parseOpenMeteoCsv, type ForecastDay } from './forecast';

export const TIMEOUT_MS = 10000;

export interface StorageAdapter {
  getItem: (key: string) => Promise<string | null> | string | null;
  setItem: (key: string, value: string) => Promise<void> | void;
}

export const browserStorage: StorageAdapter = {
  getItem: (key: string) => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string) => {
    window.localStorage.setItem(key, value);
  },
};

export type FetchProblem = 'offline' | 'server';

export type ForecastResult =
  | { source: 'live'; days: ForecastDay[]; savedAt: string }
  | { source: 'saved'; days: ForecastDay[]; savedAt: string; problem: FetchProblem }
  | { source: 'csv'; days: ForecastDay[]; problem: FetchProblem }
  | { source: 'none'; days: []; problem: FetchProblem };

interface SavedForecastPayload {
  version: number;
  savedAt: string;
  days: ForecastDay[];
}

export async function fetchJson(
  url: string,
  fetchFn: typeof fetch = fetch,
  timeoutMs: number = TIMEOUT_MS,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchFn(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`The weather service answered with status ${response.status}.`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export function copyKey(city: City): string {
  return `rain-check:${city.id}`;
}

export async function saveCopy(
  storage: StorageAdapter,
  city: City,
  days: ForecastDay[],
  savedAt: string,
): Promise<void> {
  await storage.setItem(copyKey(city), JSON.stringify({ version: 1, savedAt, days }));
}

export async function readCopy(
  storage: StorageAdapter,
  city: City,
): Promise<SavedForecastPayload | null> {
  try {
    const raw = await storage.getItem(copyKey(city));
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<SavedForecastPayload> | null;
    return data && data.version === 1 && Array.isArray(data.days) && typeof data.savedAt === 'string'
      ? (data as SavedForecastPayload)
      : null;
  } catch {
    return null;
  }
}

export interface LoadForecastOptions {
  fetchFn?: typeof fetch;
  storage?: StorageAdapter;
  now?: Date;
  timeoutMs?: number;
}

export async function loadForecast(
  city: City,
  {
    fetchFn = fetch,
    storage = browserStorage,
    now = new Date(),
    timeoutMs = TIMEOUT_MS,
  }: LoadForecastOptions = {},
): Promise<ForecastResult> {
  let days: ForecastDay[];

  try {
    const json = await fetchJson(forecastUrl(city), fetchFn, timeoutMs);
    days = parseForecast(json);
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    const isNavigatorOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const problem: FetchProblem =
      err instanceof TypeError || isAbort || isNavigatorOffline ? 'offline' : 'server';
    const saved = await readCopy(storage, city);

    if (saved) {
      return {
        source: 'saved',
        days: saved.days,
        savedAt: saved.savedAt,
        problem,
      };
    }

    if (city.csvFallback) {
      try {
        const csvResponse = await fetchFn(city.csvFallback);
        if (csvResponse.ok) {
          const csvText = await csvResponse.text();
          const csvDays = parseOpenMeteoCsv(csvText);
          if (csvDays.length > 0) {
            return {
              source: 'csv',
              days: csvDays,
              problem,
            };
          }
        }
      } catch {
        // Fall through to none state if local CSV fallback cannot be read.
      }
    }

    return {
      source: 'none',
      days: [],
      problem,
    };
  }

  const savedAt = now.toISOString();
  try {
    await saveCopy(storage, city, days, savedAt);
  } catch {
    // A copy that cannot be saved is no reason to hide the live forecast.
  }

  return {
    source: 'live',
    days,
    savedAt,
  };
}
