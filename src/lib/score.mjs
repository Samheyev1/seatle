/**
 * Politically neutral score.
 * Absolute error is the L1 distance between two seat vectors.
 * Moving one seat off the list that won it, onto a list that did not,
 * increases the absolute error by 2. The maximum is therefore 2 × seats.
 * Accuracy does not depend on which party is over- or under-predicted.
 *
 * @param {{id: string}[]} units
 * @param {Record<string, number>} actualById
 * @param {Record<string, number>} predictedById
 * @param {number} totalSeats
 */
export function scorePrediction(units, actualById, predictedById, totalSeats) {
  let absoluteError = 0;
  let exactMatches = 0;
  for (const unit of units) {
    const actual = actualById[unit.id] || 0;
    const predicted = predictedById[unit.id] || 0;
    absoluteError += Math.abs(actual - predicted);
    if (actual === predicted) exactMatches += 1;
  }
  const accuracy = round1(Math.max(0, 100 * (1 - absoluteError / (2 * totalSeats))));
  return {
    absoluteError,
    averageError: round2(absoluteError / units.length),
    exactMatches,
    lists: units.length,
    accuracy,
    stars: starsFor(accuracy),
  };
}

function starsFor(accuracy) {
  if (accuracy >= 100) return 5;
  if (accuracy >= 92) return 4;
  if (accuracy >= 80) return 3;
  if (accuracy >= 65) return 2;
  if (accuracy >= 45) return 1;
  return 0;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

export const SCORING_COPY = {
  headline: "The score measures distance, not politics.",
  body: "Each list is compared with the model seat total. A perfect match scores 100. Giving a seat to one list and missing it on another counts as an error of 2, because both lists are wrong by one. The same miss scores the same whether the seats move towards a large party or a small one. Five stars is an exact parliament. Four stars is 92 or better. Three is 80. Two is 65. One is 45.",
};
