import { shiftDateKey } from "./daily.mjs";

const KEY = "seatle.stats.v1";

export function emptyStats() {
  return {
    streak: 0,
    lastDaily: null,
    gamesPlayed: 0,
    totalAccuracy: 0,
    bestAccuracy: null,
    byChallenge: {},
  };
}

export function loadStats() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyStats();
    return { ...emptyStats(), ...JSON.parse(raw) };
  } catch {
    return emptyStats();
  }
}

export function recordResult(stats, challengeId, accuracy, daily) {
  const next = {
    ...stats,
    byChallenge: { ...stats.byChallenge },
    gamesPlayed: stats.gamesPlayed + 1,
    totalAccuracy: stats.totalAccuracy + accuracy,
    bestAccuracy: Math.max(stats.bestAccuracy ?? 0, accuracy),
  };
  const previous = next.byChallenge[challengeId] || { plays: 0, best: 0 };
  next.byChallenge[challengeId] = {
    plays: previous.plays + 1,
    best: Math.max(previous.best, accuracy),
  };
  if (daily && challengeId === daily.id) {
    if (next.lastDaily !== daily.key) {
      const yesterday = shiftDateKey(daily.key, -1);
      next.streak = next.lastDaily === yesterday ? next.streak + 1 : 1;
      next.lastDaily = daily.key;
    }
  }
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function averageScore(stats) {
  if (!stats.gamesPlayed) return null;
  return Math.round((stats.totalAccuracy / stats.gamesPlayed) * 10) / 10;
}
