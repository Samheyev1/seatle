import assert from "node:assert/strict";
import test from "node:test";
import { allocate } from "../src/lib/allocate.mjs";
import { scorePrediction } from "../src/lib/score.mjs";
import { layoutSeats } from "../src/lib/layout.mjs";
import { dailyChallengeId } from "../src/lib/daily.mjs";
import { getChallenge, isOnMainList } from "../src/game/challenges.mjs";
import catalog from "../src/data/generated/elections.json" with { type: "json" };

test("small D'Hondt and Sainte-Laguë examples", () => {
  const units = [
    { id: "a", name: "A", votes: 100 },
    { id: "b", name: "B", votes: 80 },
    { id: "c", name: "C", votes: 30 },
  ];
  assert.deepEqual(allocate(units, 5, "dhondt").seatsById, { a: 3, b: 2, c: 0 });
  assert.deepEqual(allocate(units, 5, "sainte-lague").seatsById, { a: 2, b: 2, c: 1 });
});

test("practice puzzles have known answers and invented parties", () => {
  const warm = getChallenge("warm-up");
  assert.equal(warm.fictional, true);
  assert.equal(warm.units.reduce((sum, unit) => sum + unit.votes, 0), 100000);
  assert.equal(warm.units.reduce((sum, unit) => sum + unit.fptp, 0), 100);
  assert.deepEqual(allocate(warm.units, 100, "dhondt").seatsById, { north: 42, east: 27, west: 17, south: 14 });

  const six = getChallenge("six-lists");
  assert.deepEqual(allocate(six.units, 100, "dhondt").seatsById, { north: 34, east: 24, west: 15, south: 13, coast: 9, vale: 5 });
});

test("2024 pipeline matches a fresh D'Hondt and Sainte-Laguë run", () => {
  const election = catalog.elections.ge2024;
  assert.equal(election.validVotes, 28809340);
  assert.equal(election.units.reduce((sum, unit) => sum + unit.fptp, 0), 650);
  assert.equal(election.checks.every((item) => item.ok), true);
  const dh = allocate(election.units, 650, "dhondt");
  const sl = allocate(election.units, 650, "sainte-lague");
  for (const unit of election.units) {
    assert.equal(dh.seatsById[unit.id], election.dhondt[unit.id] || 0, unit.name);
    assert.equal(sl.seatsById[unit.id], election.sainteLague[unit.id] || 0, unit.name);
  }
  assert.equal(dh.seatsById["ec:PP53"], 227);
  assert.equal(dh.seatsById["ec:PP52"], 160);
  assert.equal(dh.seatsById["ec:PP7931"], 96);
  assert.equal(dh.tiedBoundary, false);
  const independents = election.units.filter((unit) => unit.kind === "independent");
  assert.equal(independents.length, 459);
  assert.equal(independents.every((unit) => unit.candidates === 1), true);
  assert.equal(independents.reduce((sum, unit) => sum + unit.fptp, 0), 6);
});

test("pooling the Northern Ireland Conservative registration does not change the 2024 D'Hondt seats", () => {
  const election = catalog.elections.ge2024;
  const ni = election.units.find((unit) => unit.id === "ec:PP51");
  const units = election.units
    .filter((unit) => unit.id !== "ec:PP51")
    .map((unit) => (unit.id === "ec:PP52" ? { ...unit, votes: unit.votes + ni.votes } : unit));
  const merged = allocate(units, 650, "dhondt");
  assert.equal(merged.seatsById["ec:PP52"], 160);
  assert.equal(units.reduce((sum, unit) => sum + unit.votes, 0), 28809340);
});

test("2019 answers recompute and headline parties keep their published seats", () => {
  const election = catalog.elections.ge2019;
  assert.equal(election.validVotes, 32014110);
  assert.equal(election.checks.every((item) => item.ok), true);
  const dh = allocate(election.units, 650, "dhondt");
  for (const unit of election.units) {
    assert.equal(dh.seatsById[unit.id], election.dhondt[unit.id] || 0, unit.name);
  }
  assert.equal(dh.seatsById["ec:PP52"], 290);
  assert.equal(dh.seatsById["ec:PP53"], 213);
  assert.equal(election.units.find((unit) => unit.id === "ec:PP52").fptp, 365);
  assert.equal(election.units.find((unit) => unit.id === "ec:PP53").fptp, 202);
  assert.equal(election.units.filter((unit) => unit.kind === "independent").every((unit) => unit.candidates === 1), true);
});

test("rounded 2024 keeps every real constituency win and still fills 650 seats", () => {
  const rounded = getChallenge("rounded-2024");
  assert.equal(rounded.fictional, false);
  assert.equal(rounded.units.reduce((sum, unit) => sum + unit.fptp, 0), 650);
  assert.equal(rounded.units.every((unit) => unit.votes % 10000 === 0), true);
  const result = allocate(rounded.units, 650, "dhondt");
  assert.equal(result.total, 650);
  assert.notEqual(result.seatsById["ec:PP53"], 411);
});

test("every 2024 list that wins a model seat is on the main playing list", () => {
  for (const id of ["exact-2024", "full-2024", "compare-2024"]) {
    const challenge = getChallenge(id);
    const actual = allocate(challenge.units, 650, challenge.system).seatsById;
    for (const unit of challenge.units) {
      if ((actual[unit.id] || 0) > 0) assert.equal(isOnMainList(unit, challenge.focus), true, `${id} ${unit.name}`);
    }
  }
});

test("score is politically symmetric", () => {
  const units = [
    { id: "a", name: "A" },
    { id: "b", name: "B" },
  ];
  const actual = { a: 3, b: 2 };
  const perfect = scorePrediction(units, actual, { a: 3, b: 2 }, 5);
  assert.equal(perfect.accuracy, 100);
  assert.equal(perfect.stars, 5);
  const favourA = scorePrediction(units, actual, { a: 4, b: 1 }, 5);
  const favourB = scorePrediction(units, actual, { a: 2, b: 3 }, 5);
  assert.equal(favourA.absoluteError, 2);
  assert.equal(favourB.absoluteError, 2);
  assert.equal(favourA.accuracy, favourB.accuracy);
  assert.ok(favourA.stars < 5);
});

test("the daily puzzle depends only on the UTC date", () => {
  const morning = dailyChallengeId(new Date("2026-12-05T00:30:00Z"));
  const evening = dailyChallengeId(new Date("2026-12-05T23:30:00Z"));
  const next = dailyChallengeId(new Date("2026-12-06T00:30:00Z"));
  assert.equal(morning.id, evening.id);
  assert.equal(morning.key, "2026-12-05");
  assert.notEqual(morning.key, next.key);
});

test("hemicycle layouts place every seat", () => {
  for (const total of [100, 650]) {
    assert.equal(layoutSeats(total).length, total);
  }
});
