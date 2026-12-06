import { PRACTICE_IDS } from "../game/challenges.mjs";

export function utcDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function shiftDateKey(key, days) {
  const date = new Date(`${key}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatDateKey(key) {
  const date = new Date(`${key}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Same puzzle for every player on the same UTC date. */
export function dailyChallengeId(date = new Date()) {
  const key = utcDateKey(date);
  let hash = 2166136261;
  for (const char of key) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  const index = (hash >>> 0) % PRACTICE_IDS.length;
  return { id: PRACTICE_IDS[index], key };
}
