import catalog from "../data/generated/elections.json" with { type: "json" };

const fictional = (id, name, short, color, votes, fptp) => ({
  id,
  name,
  short,
  color,
  votes,
  fptp,
  kind: "party",
  candidates: 100,
  ecId: null,
  person: null,
  constituency: null,
  ballotVotes: { [name]: votes },
});

export const PRACTICE_IDS = ["warm-up", "six-lists", "rounded-2024", "exact-2024", "compare-2024", "full-2024"];

const definitions = [
  {
    id: "warm-up",
    level: 1,
    lane: "practice",
    title: "Warm-up",
    kicker: "Level 1 · 100 seats",
    summary: "Four fictional parties and rounded votes. Learn the controls before the real election.",
    system: "dhondt",
    seats: 100,
    fictional: true,
    focus: "all",
    answerLabel: "D'Hondt",
    units: [
      fictional("north", "North", "N", "#2F6F62", 41000, 58),
      fictional("east", "East", "E", "#D4893A", 27000, 24),
      fictional("west", "West", "W", "#3E5E86", 17500, 13),
      fictional("south", "South", "S", "#A14B55", 14500, 5),
    ],
  },
  {
    id: "six-lists",
    level: 2,
    lane: "practice",
    title: "Six lists",
    kicker: "Level 2 · 100 seats",
    summary: "Still a practice House. Six fictional parties, so the close seats start to matter.",
    system: "dhondt",
    seats: 100,
    fictional: true,
    focus: "all",
    answerLabel: "D'Hondt",
    units: [
      fictional("north", "North", "N", "#2F6F62", 33500, 46),
      fictional("east", "East", "E", "#D4893A", 24100, 21),
      fictional("west", "West", "W", "#3E5E86", 15200, 14),
      fictional("south", "South", "S", "#A14B55", 12800, 11),
      fictional("coast", "Coast", "C", "#6E5688", 9100, 6),
      fictional("vale", "Vale", "V", "#8A8F3A", 5300, 2),
    ],
  },
  {
    id: "rounded-2024",
    level: 3,
    lane: "practice",
    title: "Rounded 2024",
    kicker: "Level 3 · 650 seats",
    summary: "The real 2024 election, with votes rounded to the nearest 10,000. Smaller lists wait until later.",
    system: "dhondt",
    seats: 650,
    fictional: false,
    electionId: "ge2024",
    roundTo: 10000,
    minimumVotes: 50000,
    focus: "all",
    answerLabel: "D'Hondt on rounded votes",
  },
  {
    id: "exact-2024",
    level: 4,
    lane: "practice",
    title: "Exact votes",
    kicker: "Level 4 · 650 seats",
    summary: "Exact 2024 vote totals. The model uses every list. You fill the lists large enough to be in the running.",
    system: "dhondt",
    seats: 650,
    fictional: false,
    electionId: "ge2024",
    focus: "contenders",
    answerLabel: "National D'Hondt",
  },
  {
    id: "compare-2024",
    level: 5,
    lane: "practice",
    title: "Two formulas",
    kicker: "Level 5 · D'Hondt and Sainte-Laguë",
    summary: "The D'Hondt seats are given. Predict the Sainte-Laguë seats from the same 2024 votes.",
    system: "sainte-lague",
    compareFrom: "dhondt",
    seats: 650,
    fictional: false,
    electionId: "ge2024",
    focus: "contenders",
    answerLabel: "Sainte-Laguë",
  },
  {
    id: "full-2024",
    level: 6,
    lane: "practice",
    title: "The full House",
    kicker: "Level 6 · complete 2024 data",
    summary: "Every registered party, the Speaker, and every independent candidate, from the exact 2024 votes.",
    system: "dhondt",
    seats: 650,
    fictional: false,
    electionId: "ge2024",
    focus: "full",
    answerLabel: "National D'Hondt",
  },
  {
    id: "ge2019",
    level: null,
    lane: "history",
    title: "2019 general election",
    kicker: "Historical · 650 seats",
    summary: "Exact 2019 votes. National D'Hondt, no threshold. Independents stay separate.",
    system: "dhondt",
    seats: 650,
    fictional: false,
    electionId: "ge2019",
    focus: "full",
    answerLabel: "National D'Hondt",
  },
  {
    id: "compare-2019",
    level: null,
    lane: "compare",
    title: "2019, two formulas",
    kicker: "System comparison · 2019",
    summary: "D'Hondt is on the table. Work out Sainte-Laguë for the 2019 votes.",
    system: "sainte-lague",
    compareFrom: "dhondt",
    seats: 650,
    fictional: false,
    electionId: "ge2019",
    focus: "contenders",
    answerLabel: "Sainte-Laguë",
  },
];

export function systemName(system) {
  return system === "sainte-lague" ? "Sainte-Laguë" : "D'Hondt";
}

export function listChallenges() {
  return definitions.map((definition) => {
    const resolved = getChallenge(definition.id);
    return {
      id: definition.id,
      level: definition.level,
      lane: definition.lane,
      title: definition.title,
      kicker: definition.kicker,
      summary: definition.summary,
      system: definition.system,
      seats: definition.seats,
      fictional: definition.fictional,
      lists: resolved.units.length,
    };
  });
}

/**
 * @typedef {object} SeatUnit
 * @property {string} id
 * @property {string} name
 * @property {string} short
 * @property {string} color
 * @property {number} votes
 * @property {number} fptp
 * @property {string} kind
 * @property {number} candidates
 * @property {string | null} ecId
 * @property {string | null} person
 * @property {string | null} constituency
 * @property {Record<string, number>=} ballotVotes
 */

/**
 * @param {string} id
 * @returns {(SeatUnit & {
 *   id: string,
 *   level: number | null,
 *   lane: string,
 *   title: string,
 *   kicker: string,
 *   summary: string,
 *   system: "dhondt" | "sainte-lague",
 *   seats: number,
 *   fictional: boolean,
 *   focus: string,
 *   answerLabel: string,
 *   totalVotes: number,
 *   roundTo?: number,
 *   minimumVotes?: number,
 *   compareFrom?: string,
 *   election: null | {
 *     dhondt: Record<string, number>,
 *     classificationNotes: string[],
 *     source: { candidateFile: string, retrieved: string }
 *   },
 *   units: SeatUnit[]
 * }) | null}
 */
export function getChallenge(id) {
  const definition = definitions.find((item) => item.id === id);
  if (!definition) return null;
  if (definition.units) {
    const totalVotes = definition.units.reduce((sum, unit) => sum + unit.votes, 0);
    return { ...definition, totalVotes, election: null, catalog };
  }
  const election = catalog.elections[definition.electionId];
  let units = election.units.map((unit) => ({ ...unit }));
  if (definition.minimumVotes) {
    units = units.filter((unit) => unit.votes >= definition.minimumVotes || unit.fptp > 0);
  }
  if (definition.roundTo) {
    units = units.map((unit) => ({
      ...unit,
      votes: Math.round(unit.votes / definition.roundTo) * definition.roundTo,
    }));
    units = units.filter((unit) => unit.votes > 0);
  }
  const totalVotes = units.reduce((sum, unit) => sum + unit.votes, 0);
  return { ...definition, units, totalVotes, election };
}

export function isOnMainList(unit, focus) {
  if (focus === "all") return true;
  if (unit.fptp > 0 || unit.votes >= 20000) return true;
  if (focus === "full") return unit.kind !== "independent" || unit.votes >= 8000;
  return false;
}

export function storedResult(election, system) {
  if (!election) return null;
  return system === "sainte-lague" ? election.sainteLague : election.dhondt;
}

export { catalog };
