/**
 * Highest-averages seat allocation.
 * Quotients are compared as exact ratios (votes / divisor) with BigInt,
 * so large vote totals are not rounded before the ranking.
 *
 * Tie-break, in order: more votes, then name A–Z (en), then smaller divisor.
 * There is no electoral threshold.
 *
 * @param {{id: string, name: string, votes: number}[]} units
 * @param {number} seats
 * @param {"dhondt" | "sainte-lague"} method
 */
export function allocate(units, seats, method = "dhondt") {
  if (!Number.isInteger(seats) || seats < 1) {
    throw new Error(`Seat count must be a positive integer (received ${seats}).`);
  }
  if (method !== "dhondt" && method !== "sainte-lague") {
    throw new Error(`Unknown method ${method}.`);
  }

  const state = units.map((unit) => {
    if (!Number.isInteger(unit.votes) || unit.votes < 0) {
      throw new Error(`Votes for ${unit.name} must be a non-negative integer.`);
    }
    return { id: unit.id, name: unit.name, votes: unit.votes, won: 0 };
  });

  /** @type {Record<string, number>} */
  const seatsById = {};
  for (const unit of state) seatsById[unit.id] = 0;

  /** @type {{id: string, name: string, votes: number, divisor: number} | null} */
  let last = null;
  const steps = [];

  for (let placed = 0; placed < seats; placed++) {
    let best = null;
    let bestDivisor = 1;
    for (const unit of state) {
      const divisor = method === "dhondt" ? unit.won + 1 : unit.won * 2 + 1;
      if (!best || quotientHigher(unit, divisor, best, bestDivisor)) {
        best = unit;
        bestDivisor = divisor;
      }
    }
    if (!best) throw new Error("No lists available to allocate.");
    best.won += 1;
    seatsById[best.id] = best.won;
    last = { id: best.id, name: best.name, votes: best.votes, divisor: bestDivisor };
    steps.push({
      seat: placed + 1,
      id: best.id,
      name: best.name,
      votes: best.votes,
      divisor: bestDivisor,
      quotient: best.votes / bestDivisor,
    });
  }

  let nextUnit = null;
  let nextDivisor = 1;
  for (const unit of state) {
    const divisor = method === "dhondt" ? unit.won + 1 : unit.won * 2 + 1;
    if (!nextUnit || quotientHigher(unit, divisor, nextUnit, nextDivisor)) {
      nextUnit = unit;
      nextDivisor = divisor;
    }
  }

  const tiedBoundary = Boolean(
    last &&
      nextUnit &&
      sameQuotient(last.votes, last.divisor, nextUnit.votes, nextDivisor),
  );

  return {
    method,
    seats,
    seatsById,
    total: state.reduce((sum, unit) => sum + unit.won, 0),
    cutoff: last
      ? {
          id: last.id,
          name: last.name,
          votes: last.votes,
          divisor: last.divisor,
          quotient: last.votes / last.divisor,
        }
      : null,
    next: nextUnit
      ? {
          id: nextUnit.id,
          name: nextUnit.name,
          votes: nextUnit.votes,
          divisor: nextDivisor,
          quotient: nextUnit.votes / nextDivisor,
        }
      : null,
    tiedBoundary,
    steps,
  };
}

function quotientHigher(a, aDivisor, b, bDivisor) {
  const left = BigInt(a.votes) * BigInt(bDivisor);
  const right = BigInt(b.votes) * BigInt(aDivisor);
  if (left !== right) return left > right;
  if (a.votes !== b.votes) return a.votes > b.votes;
  const byName = a.name.localeCompare(b.name, "en");
  if (byName !== 0) return byName < 0;
  return aDivisor < bDivisor;
}

function sameQuotient(votesA, divA, votesB, divB) {
  return BigInt(votesA) * BigInt(divB) === BigInt(votesB) * BigInt(divA);
}

/**
 * Largest-remainder (Hare) allocation. Used only as a teaching contrast.
 * It is not the puzzle answer.
 */
export function hareLargestRemainder(units, seats) {
  const votes = units.reduce((sum, unit) => sum + unit.votes, 0);
  if (votes <= 0) throw new Error("No votes to apportion.");
  const quota = votes / seats;
  const rows = units.map((unit) => {
    const exact = unit.votes / quota;
    const base = Math.floor(exact);
    return { id: unit.id, base, remainder: exact - base, votes: unit.votes, name: unit.name };
  });
  let left = seats - rows.reduce((sum, row) => sum + row.base, 0);
  const order = [...rows].sort((a, b) => b.remainder - a.remainder || b.votes - a.votes || a.name.localeCompare(b.name, "en"));
  const extra = new Set(order.slice(0, Math.max(0, left)).map((row) => row.id));
  /** @type {Record<string, number>} */
  const seatsById = {};
  for (const row of rows) seatsById[row.id] = row.base + (extra.has(row.id) ? 1 : 0);
  return seatsById;
}
