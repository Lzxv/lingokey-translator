import { DEFAULT_SETTINGS } from './constants.js';

const SETTINGS_KEY = 'lingokey_settings';
const CACHE_KEY = 'lingokey_cache';
const STATS_KEY = 'lingokey_stats';

export async function getSettings() {
  const data = await chrome.storage.local.get(SETTINGS_KEY);
  const stored = data[SETTINGS_KEY];
  if (!stored) {
    return structuredClone(DEFAULT_SETTINGS);
  }
  const merged = {
    ...DEFAULT_SETTINGS,
    ...stored,
    profiles:
      Array.isArray(stored.profiles) && stored.profiles.length > 0
        ? stored.profiles
        : structuredClone(DEFAULT_SETTINGS.profiles)
  };
  if (!merged.profiles.some((p) => p.id === merged.activeProfileId)) {
    merged.activeProfileId = merged.profiles[0].id;
  }
  return merged;
}

export async function saveSettings(settings) {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
  return settings;
}

export function getActiveProfile(settings, profileId) {
  const id = profileId || settings.activeProfileId;
  return settings.profiles.find((p) => p.id === id) || settings.profiles[0];
}

export async function loadCacheEntries() {
  const data = await chrome.storage.local.get(CACHE_KEY);
  return Array.isArray(data[CACHE_KEY]) ? data[CACHE_KEY] : [];
}

export async function saveCacheEntries(entries) {
  await chrome.storage.local.set({ [CACHE_KEY]: entries });
}

export async function clearCacheStorage() {
  await chrome.storage.local.remove(CACHE_KEY);
}

export async function getStats() {
  const data = await chrome.storage.local.get(STATS_KEY);
  return (
    data[STATS_KEY] || {
      totalTranslations: 0,
      cacheHits: 0,
      totalChars: 0
    }
  );
}

export async function recordStats({ chars = 0, cached = false, count = 1 }) {
  const stats = await getStats();
  stats.totalTranslations += count;
  stats.totalChars += chars;
  if (cached) stats.cacheHits += count;
  await chrome.storage.local.set({ [STATS_KEY]: stats });
  return stats;
}
