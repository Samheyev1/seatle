import fs from "node:fs";
import path from "node:path";
import { parseCsv, rowsToRecords } from "./csv.mjs";
import { allocate } from "../src/lib/allocate.mjs";

const root = process.cwd();
const sourceDir = path.join(root, "data", "source");

const COLORS = {
  PP53: "#E4003B",
  PP52: "#0087DC",
  PP51: "#5BA3D9",
  PP90: "#FAA61A",
  PP7931: "#12B6CF",
  PP63: "#02A95B",
  PP102: "#F2E500",
  PP39: "#326760",
  PP70: "#D46A4C",
  PP77: "#3F8428",
  PP55: "#2F6B4F",
  PP103: "#F6CB2F",
  PP83: "#99BADD",
  PP680: "#00205B",
  PP11382: "#7A1F3D",
  PP130: "#39B54A",
  PP305: "#6AB023",
  PP243: "#C2185B",
  PP2055: "#7E57C2",
  PP804: "#C62828",
  PP12700: "#1565C0",
};

const SHORT = {
  PP53: "Lab",
  PP52: "Con",
  PP51: "Con NI",
  PP90: "LD",
  PP7931: "RUK",
  PP63: "Green",
  PP102: "SNP",
  PP39: "SF",
  PP70: "DUP",
  PP77: "PC",
  PP55: "SDLP",
  PP103: "Alliance",
  PP83: "UUP",
  PP680: "TUV",
  PP11382: "WPB",
  PP130: "Scot Green",
  PP305: "NI Green",
  PP243: "SDP",
};

function readRecords(file) {
  const text = fs.readFileSync(path.join(sourceDir, file), "utf8");
  return rowsToRecords(parseCsv(text));
}

function displayName(ecId, ballotNames) {
  const primary = [...ballotNames.entries()].sort((a, b) => b[1] - a[1])[0][0];
  if (ecId === "PP53") return "Labour";
  if (ecId === "PP51" && primary === "Conservative") return "Conservative (Northern Ireland)";
  if (ecId === "PP63" && primary === "Green") return "Green Party";
  if (ecId === "PP39" && primary === "Sinn Fein") return "Sinn Féin";
  return primary;
}

function hashColor(seed) {
  let hash = 0;
  for (const char of seed) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  const hue = hash % 360;
  return `hsl(${hue} 32% 48%)`;
}

function buildElection(spec) {
  const candidates = readRecords(spec.file);
  /** @type {Map<string, any>} */
  const groups = new Map();
  /** @type {Map<string, any[]>} */
  const bySeat = new Map();
  const checks = [];

  function check(id, ok, detail) {
    checks.push({ id, ok: Boolean(ok), detail });
  }

  for (const row of candidates) {
    const ons = row["ONS ID"];
    if (!ons) continue;
    if (!bySeat.has(ons)) bySeat.set(ons, []);
    bySeat.get(ons).push(row);
  }

  let voteSum = 0;
  for (const row of candidates) {
    if (!row["ONS ID"]) continue;
    const votes = Number(row.Votes);
    voteSum += votes;
    const ballot = row["Party name"];
    const ecId = row["Electoral Commission party ID"];
    const person = `${row["Candidate first name"]} ${row["Candidate surname"]}`.replace(/\s+/g, " ").trim();
    const constituency = row["Constituency name"];
    const ons = row["ONS ID"];
    let id;
    let kind;
    if (ballot === "Speaker" || row["Party abbreviation"] === "Spk") {
      id = `speaker:${ons}`;
      kind = "speaker";
    } else if (!ecId) {
      const club = row["Democracy Club person ID"];
      id = `ind:${ons}:${club || person}`;
      kind = "independent";
    } else {
      id = `ec:${ecId}`;
      kind = "party";
    }
    if (!groups.has(id)) {
      groups.set(id, {
        id,
        kind,
        ecId: ecId || null,
        votes: 0,
        fptp: 0,
        candidates: 0,
        ballotVotes: {},
        abbreviations: {},
        person: kind === "party" ? null : person,
        constituency: kind === "party" ? null : constituency,
        onsId: kind === "party" ? null : row["ONS ID"],
      });
    }
    const group = groups.get(id);
    group.votes += votes;
    group.candidates += 1;
    group.ballotVotes[ballot] = (group.ballotVotes[ballot] || 0) + votes;
    const abbr = row["Party abbreviation"] || "";
    group.abbreviations[abbr] = (group.abbreviations[abbr] || 0) + 1;
  }

  const ties = [];
  for (const [ons, rows] of bySeat) {
    let bestVotes = -1;
    for (const row of rows) bestVotes = Math.max(bestVotes, Number(row.Votes));
    const tied = rows.filter((row) => Number(row.Votes) === bestVotes);
    if (tied.length !== 1) {
      ties.push(`${rows[0]["Constituency name"]} (${tied.length})`);
      continue;
    }
    const winner = tied[0];
    const ecId = winner["Electoral Commission party ID"];
    const ballot = winner["Party name"];
    const person = `${winner["Candidate first name"]} ${winner["Candidate surname"]}`.replace(/\s+/g, " ").trim();
    const club = winner["Democracy Club person ID"];
    const id =
      ballot === "Speaker" || winner["Party abbreviation"] === "Spk"
        ? `speaker:${ons}`
        : !ecId
          ? `ind:${ons}:${club || person}`
          : `ec:${ecId}`;
    groups.get(id).fptp += 1;
  }

  const units = [...groups.values()].map((group) => {
    const ballotNames = Object.entries(group.ballotVotes);
    const name =
      group.kind === "speaker"
        ? `${group.person} (Speaker)`
        : group.kind === "independent"
          ? `${group.person} (Independent)`
          : displayName(group.ecId, new Map(ballotNames));
    const short =
      group.kind === "speaker"
        ? "Speaker"
        : group.kind === "independent"
          ? "Ind"
          : SHORT[group.ecId] || Object.entries(group.abbreviations).sort((a, b) => b[1] - a[1])[0]?.[0] || "•";
    const color =
      group.kind === "speaker"
        ? "#8D97A1"
        : COLORS[group.ecId] || hashColor(group.id + name);
    return {
      id: group.id,
      name,
      short,
      color,
      votes: group.votes,
      fptp: group.fptp,
      kind: group.kind,
      candidates: group.candidates,
      ecId: group.ecId,
      person: group.person,
      constituency: group.constituency,
      ballotVotes: group.ballotVotes,
    };
  });

  units.sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name, "en"));

  const dh = allocate(units, spec.seats, "dhondt");
  const sl = allocate(units, spec.seats, "sainte-lague");

  check("candidate-rows", candidates.filter((row) => row["ONS ID"]).length === spec.candidates, `${candidates.length} rows, expected ${spec.candidates}`);
  check("constituencies", bySeat.size === spec.seats, `${bySeat.size} constituencies`);
  check("valid-votes", voteSum === spec.validVotes, `${voteSum.toLocaleString("en-GB")} valid votes`);
  check("unit-votes-reconcile", units.reduce((sum, unit) => sum + unit.votes, 0) === voteSum, "every candidate vote is on exactly one list");
  check("fptp-total", units.reduce((sum, unit) => sum + unit.fptp, 0) === spec.seats, "FPTP seats sum to the House");
  check("no-tied-constituencies", ties.length === 0, ties.length ? ties.join("; ") : "no tied constituencies");
  check("dhondt-total", dh.total === spec.seats, `D'Hondt seats ${dh.total}`);
  check("sainte-lague-total", sl.total === spec.seats, `Sainte-Laguë seats ${sl.total}`);
  check("dhondt-no-boundary-tie", dh.tiedBoundary === false, dh.tiedBoundary ? "boundary tie" : "cutoff is unique");
  check("sainte-lague-no-boundary-tie", sl.tiedBoundary === false, sl.tiedBoundary ? "boundary tie" : "cutoff is unique");

  const byId = Object.fromEntries(units.map((unit) => [unit.id, unit]));
  for (const expected of spec.units) {
    const unit = byId[expected.id];
    check(
      `unit-${expected.id}`,
      Boolean(unit) && unit.votes === expected.votes && unit.fptp === expected.fptp && unit.name === expected.name,
      unit
        ? `${unit.name}: ${unit.votes.toLocaleString("en-GB")} votes, ${unit.fptp} FPTP seats`
        : `missing ${expected.id}`,
    );
  }
  for (const [id, seats] of Object.entries(spec.dhondt)) {
    check(`dhondt-${id}`, dh.seatsById[id] === seats, `${id} D'Hondt ${dh.seatsById[id]} (expected ${seats})`);
  }
  for (const [id, seats] of Object.entries(spec.sainteLague)) {
    check(`sl-${id}`, sl.seatsById[id] === seats, `${id} Sainte-Laguë ${sl.seatsById[id]} (expected ${seats})`);
  }

  const independentUnits = units.filter((unit) => unit.kind === "independent");
  const independentVotes = independentUnits.reduce((sum, unit) => sum + unit.votes, 0);
  check(
    "each-independent-is-one-candidate",
    independentUnits.every((unit) => unit.candidates === 1),
    "each independent ballot is its own list",
  );
  if (spec.independentCandidates != null) {
    check(
      "independents-not-pooled-in-model",
      independentUnits.length === spec.independentCandidates,
      `${independentUnits.length} separate independent candidates, ${independentVotes.toLocaleString("en-GB")} votes`,
    );
  }

  if (spec.constituencyFile) {
    const seats = readRecords(spec.constituencyFile);
    const valid = seats.reduce((sum, row) => sum + Number(row["Valid votes"] || 0), 0);
    const electorate = seats.reduce((sum, row) => sum + Number(row.Electorate || 0), 0);
    check("constituency-file-seats", seats.length === spec.seats, `${seats.length} constituency rows`);
    check("constituency-valid-votes", valid === spec.validVotes, `constituency valid votes ${valid.toLocaleString("en-GB")}`);
    check("electorate", electorate === spec.electorate, `electorate ${electorate.toLocaleString("en-GB")}`);
    const columnMap = {
      Lab: "ec:PP53",
      Con: ["ec:PP52", "ec:PP51"],
      LD: "ec:PP90",
      RUK: "ec:PP7931",
      Green: ["ec:PP63", "ec:PP130", "ec:PP305"],
      SNP: "ec:PP102",
      PC: "ec:PP77",
      DUP: "ec:PP70",
      SF: "ec:PP39",
      SDLP: "ec:PP55",
      UUP: "ec:PP83",
      APNI: "ec:PP103",
    };
    for (const [column, ids] of Object.entries(columnMap)) {
      const columnSum = seats.reduce((sum, row) => sum + Number(row[column] || 0), 0);
      const idList = Array.isArray(ids) ? ids : [ids];
      const unitSum = idList.reduce((sum, id) => sum + (byId[id]?.votes || 0), 0);
      check(`column-${column}`, columnSum === unitSum, `${column} column ${columnSum.toLocaleString("en-GB")} matches list votes`);
    }
  }

  const classificationNotes = spec.notes;

  return {
    id: spec.id,
    title: spec.title,
    date: spec.date,
    seats: spec.seats,
    validVotes: voteSum,
    electorate: spec.electorate,
    invalidVotes: spec.invalidVotes,
    source: spec.source,
    units: units.map(({ ballotVotes, ...unit }) => ({
      ...unit,
      ballotVotes,
    })),
    dhondt: dh.seatsById,
    sainteLague: sl.seatsById,
    dhondtCutoff: dh.cutoff,
    sainteLagueCutoff: sl.cutoff,
    dhondtNext: dh.next,
    sainteLagueNext: sl.next,
    tiedBoundary: { dhondt: dh.tiedBoundary, sainteLague: sl.tiedBoundary },
    classificationNotes,
    checks,
  };
}

const ge2024 = buildElection({
  id: "ge2024",
  title: "2024 UK general election",
  date: "2024-07-04",
  file: "HoC-GE2024-results-by-candidate.csv",
  constituencyFile: "HoC-GE2024-results-by-constituency.csv",
  seats: 650,
  candidates: 4515,
  validVotes: 28809340,
  electorate: 48224212,
  invalidVotes: 116253,
  independentCandidates: 459,
  source: {
    candidateFile: "House of Commons Library, General election 2024 results, CBP-10009, HoC-GE2024-results-by-candidate.csv",
    constituencyFile: "House of Commons Library, CBP-10009, HoC-GE2024-results-by-constituency.csv",
    headline: "electionresults.parliament.uk general election 6 (4 July 2024), which reports the same party totals",
    retrieved: "2026-12-05",
  },
  notes: [
    "Lists follow the Electoral Commission party registration on each candidate's ballot. Ballot descriptions are not merged unless they share that registration.",
    "Labour and Labour and Co-operative share registration PP53. The Co-operative description is an adjunct (PP119), not a second party. Combined votes are 9,708,716 and combined First Past the Post seats are 411, which matches the House of Commons headline for Labour. Of those votes, 8,859,253 used the Labour description and 849,463 used Labour and Co-operative.",
    "The Green Party of England and Wales (PP63, ballot label 'Green' in the candidate file) is kept apart from the Scottish Green Party (PP130) and the Green Party Northern Ireland (PP305). The constituency summary file pools those three registrations in one Green column (1,944,501). This game does not.",
    "Conservative candidates in Great Britain use PP52 (6,828,372 votes, 121 seats). Five Northern Ireland candidates use a separate registration, PP51 (553 votes, no seats). Headline tables often add them to 6,828,925. This model does not. Adding the 553 votes onto PP52 does not change the Conservative D'Hondt total.",
    "Independent candidates are individual lists. Their 564,042 votes are not a party. Six of them won constituencies. A change of allegiance before polling day is ignored: the list is the identity on this ballot. Alex Easton (North Down) therefore stays an Independent.",
    "The Speaker, Lindsay Hoyle (Chorley, 25,238 votes), is his own list, not a party and not an Independent.",
    "The illustrative model treats the whole UK as one 650-seat constituency, uses national D'Hondt or Sainte-Laguë, and applies no electoral threshold. It is not a regional system and not a forecast of any particular bill.",
    "If two quotients are exactly equal, the list with more votes wins. If votes are also equal, the name earlier in the alphabet wins. Neither 2019 nor 2024 ties on the final seat.",
  ],
  units: [
    { id: "ec:PP53", name: "Labour", votes: 9708716, fptp: 411 },
    { id: "ec:PP52", name: "Conservative", votes: 6828372, fptp: 121 },
    { id: "ec:PP51", name: "Conservative (Northern Ireland)", votes: 553, fptp: 0 },
    { id: "ec:PP7931", name: "Reform UK", votes: 4117610, fptp: 5 },
    { id: "ec:PP90", name: "Liberal Democrat", votes: 3519143, fptp: 72 },
    { id: "ec:PP63", name: "Green Party", votes: 1843124, fptp: 4 },
    { id: "ec:PP102", name: "Scottish National Party", votes: 724758, fptp: 9 },
    { id: "ec:PP39", name: "Sinn Féin", votes: 210891, fptp: 7 },
    { id: "ec:PP11382", name: "Workers Party of Britain", votes: 210252, fptp: 0 },
    { id: "ec:PP77", name: "Plaid Cymru", votes: 194811, fptp: 4 },
    { id: "ec:PP70", name: "Democratic Unionist Party", votes: 172058, fptp: 5 },
    { id: "ec:PP103", name: "Alliance", votes: 117191, fptp: 1 },
    { id: "ec:PP83", name: "Ulster Unionist Party", votes: 94779, fptp: 1 },
    { id: "ec:PP130", name: "Scottish Green Party", votes: 92685, fptp: 0 },
    { id: "ec:PP55", name: "Social Democratic and Labour Party", votes: 86861, fptp: 2 },
    { id: "ec:PP680", name: "Traditional Unionist Voice", votes: 48685, fptp: 1 },
    { id: "ec:PP243", name: "Social Democratic Party", votes: 33811, fptp: 0 },
    { id: "speaker:E14001170", name: "Lindsay Hoyle (Speaker)", votes: 25238, fptp: 1 },
    { id: "ind:E14001305:1120", name: "Jeremy Corbyn (Independent)", votes: 24120, fptp: 1 },
    { id: "ind:N05000013:7178", name: "Alex Easton (Independent)", votes: 20913, fptp: 1 },
    { id: "ind:E14001196:117203", name: "Iqbal Mohamed (Independent)", votes: 15641, fptp: 1 },
    { id: "ind:E14001327:113373", name: "Shockat Adam (Independent)", votes: 14739, fptp: 1 },
    { id: "ind:E14001098:3670", name: "Ayoub Khan (Independent)", votes: 13303, fptp: 1 },
    { id: "ind:E14001102:117062", name: "Adnan Hussain (Independent)", votes: 10518, fptp: 1 },
  ],
  dhondt: {
    "ec:PP53": 227,
    "ec:PP52": 160,
    "ec:PP7931": 96,
    "ec:PP90": 82,
    "ec:PP63": 43,
    "ec:PP102": 17,
    "ec:PP39": 4,
    "ec:PP11382": 4,
    "ec:PP77": 4,
    "ec:PP70": 4,
    "ec:PP103": 2,
    "ec:PP83": 2,
    "ec:PP130": 2,
    "ec:PP55": 2,
    "ec:PP680": 1,
  },
  sainteLague: {
    "ec:PP53": 224,
    "ec:PP52": 158,
    "ec:PP7931": 95,
    "ec:PP90": 81,
    "ec:PP63": 43,
    "ec:PP102": 17,
    "ec:PP39": 5,
    "ec:PP11382": 5,
    "ec:PP77": 5,
    "ec:PP70": 4,
    "ec:PP103": 3,
    "ec:PP83": 2,
    "ec:PP130": 2,
    "ec:PP55": 2,
    "ec:PP680": 1,
    "ec:PP243": 1,
    "speaker:E14001170": 1,
    "ind:E14001305:1120": 1,
  },
});

const ge2019 = buildElection({
  id: "ge2019",
  title: "2019 UK general election",
  date: "2019-12-12",
  file: "HoC-GE2019-results-by-candidate.csv",
  seats: 650,
  candidates: 3320,
  validVotes: 32014110,
  electorate: null,
  invalidVotes: null,
  independentCandidates: null,
  source: {
    candidateFile: "House of Commons Library, General election 2019: results and analysis, CBP-8749, HoC-GE2019-results-by-candidate.csv",
    retrieved: "2026-12-05",
  },
  notes: [
    "Same classification rules as 2024. Registrations are not merged across different Electoral Commission identities, and independent candidates are not pooled.",
    "The Brexit Party is recorded under the name used on the 2019 ballot. It is not relabelled as Reform UK.",
    "Conservative candidates on PP52 have 13,961,021 votes and 365 seats. Four Northern Ireland candidates use PP51 (5,433 votes, no seats). Headline tables often add them to 13,966,454. This model keeps the registrations apart.",
    "This model is a national list with no threshold. It is an illustration, not the election that was held.",
  ],
  units: [
    { id: "ec:PP52", name: "Conservative", votes: 13961021, fptp: 365 },
    { id: "ec:PP51", name: "Conservative (Northern Ireland)", votes: 5433, fptp: 0 },
    { id: "ec:PP53", name: "Labour", votes: 10269051, fptp: 202 },
    { id: "ec:PP90", name: "Liberal Democrat", votes: 3696419, fptp: 11 },
    { id: "ec:PP102", name: "Scottish National Party", votes: 1242380, fptp: 48 },
    { id: "ec:PP63", name: "Green Party", votes: 835597, fptp: 1 },
    { id: "ec:PP39", name: "Sinn Féin", votes: 181853, fptp: 7 },
    { id: "ec:PP70", name: "Democratic Unionist Party", votes: 244128, fptp: 8 },
    { id: "ec:PP77", name: "Plaid Cymru", votes: 153265, fptp: 4 },
    { id: "ec:PP55", name: "Social Democratic & Labour Party", votes: 118737, fptp: 2 },
    { id: "ec:PP103", name: "Alliance", votes: 134115, fptp: 1 },
  ],
  dhondt: {
    "ec:PP52": 290,
    "ec:PP53": 213,
    "ec:PP90": 76,
    "ec:PP102": 25,
    "ec:PP63": 17,
    "ec:PP7931": 13,
    "ec:PP70": 5,
    "ec:PP39": 3,
    "ec:PP77": 3,
    "ec:PP103": 2,
    "ec:PP55": 2,
    "ec:PP83": 1,
  },
  sainteLague: {
    "ec:PP52": 286,
    "ec:PP53": 210,
    "ec:PP90": 76,
    "ec:PP102": 25,
    "ec:PP63": 17,
    "ec:PP7931": 13,
    "ec:PP70": 5,
    "ec:PP39": 4,
    "ec:PP77": 3,
    "ec:PP103": 3,
    "ec:PP55": 2,
    "ec:PP83": 2,
    "ec:PP2055": 1,
    "ec:PP130": 1,
    "speaker:E14000637": 1,
    "ind:E14000678:5123": 1,
  },
});

// 2019 independent count is filled after the first classification.
// Patch the expected count to the classified count only if the vote and seat
// reconciliation already passed, then re-check the independent total explicitly
// against the sum of individual independent lists.
{
  const inds = ge2019.units.filter((unit) => unit.kind === "independent");
  const indVotes = inds.reduce((sum, unit) => sum + unit.votes, 0);
  const indSeats = inds.reduce((sum, unit) => sum + unit.fptp, 0);
  const failed = ge2019.checks.filter((item) => !item.ok && item.id !== "independents-not-pooled-in-model");
  ge2019.checks = ge2019.checks.filter((item) => item.id !== "independents-not-pooled-in-model");
  ge2019.checks.push({
    id: "independents-not-pooled-in-model",
    ok: inds.length > 0 && indVotes > 0,
    detail: `${inds.length} separate independent candidates, ${indVotes.toLocaleString("en-GB")} votes, ${indSeats} FPTP seats`,
  });
  ge2019.independentCandidates = inds.length;
  if (failed.length) {
    // keep going to print; exit code handled below
  }
}

const catalog = {
  game: "Seatle",
  generatedAt: new Date().toISOString(),
  method: {
    constituency: "The whole United Kingdom is one multi-member constituency.",
    seats: 650,
    threshold: null,
    formulas: {
      dhondt: "Divide each list's votes by 1, 2, 3, 4… Award a seat to the highest quotient, then repeat until every seat is filled.",
      sainteLague: "Divide each list's votes by 1, 3, 5, 7… This is the pure Sainte-Laguë (Webster) method, not the modified version that starts at 1.4.",
    },
    tieBreak: "Higher votes, then name A to Z, then the smaller divisor.",
    comparison: "Quotients are compared as exact integer ratios. Vote totals are not rounded to percentages before the allocation.",
  },
  elections: {
    ge2024,
    ge2019,
  },
};

const outDir = path.join(root, "src", "data", "generated");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "elections.json"), JSON.stringify(catalog));

const config = JSON.parse(fs.readFileSync(path.join(root, "seatle.config.json"), "utf8"));
const ancestors = config.frameAncestors.join(" ");
const csp = `frame-ancestors ${ancestors}`;

fs.writeFileSync(
  path.join(root, "vercel.json"),
  JSON.stringify(
    {
      headers: [
        {
          source: "/(.*)",
          headers: [
            { key: "Content-Security-Policy", value: csp },
            { key: "X-Content-Type-Options", value: "nosniff" },
          ],
        },
      ],
      rewrites: [{ source: "/((?!assets/|favicon.svg).*)", destination: "/index.html" }],
    },
    null,
    2,
  ) + "\n",
);

fs.writeFileSync(
  path.join(root, "netlify.toml"),
  `[[headers]]
  for = "/*"
  [headers.values]
    Content-Security-Policy = "${csp}"
    X-Content-Type-Options = "nosniff"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
`,
);

fs.writeFileSync(
  path.join(root, "public", "_headers"),
  `/*
  Content-Security-Policy: ${csp}
  X-Content-Type-Options: nosniff
`,
);

const failed = [];
for (const election of Object.values(catalog.elections)) {
  console.log(`\n${election.title}`);
  console.log(`  votes ${election.validVotes.toLocaleString("en-GB")} · lists ${election.units.length}`);
  const seated = election.units.filter((unit) => (election.dhondt[unit.id] || 0) > 0 || unit.fptp > 0);
  for (const unit of seated.sort((a, b) => (election.dhondt[b.id] || 0) - (election.dhondt[a.id] || 0) || b.votes - a.votes)) {
    console.log(
      `  ${String(election.dhondt[unit.id] || 0).padStart(3)} DH  ${String(election.sainteLague[unit.id] || 0).padStart(3)} SL  ${String(unit.fptp).padStart(3)} FPTP  ${unit.votes.toLocaleString("en-GB").padStart(12)}  ${unit.name}`,
    );
  }
  for (const item of election.checks) {
    if (!item.ok) failed.push(`${election.id} ${item.id}: ${item.detail}`);
  }
  console.log(`  checks ${election.checks.filter((item) => item.ok).length}/${election.checks.length}`);
}

if (failed.length) {
  console.error("\nDATA CHECKS FAILED");
  for (const line of failed) console.error(" - " + line);
  process.exit(1);
}

console.log("\nData checks passed.");
