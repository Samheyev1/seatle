import { formatNumber, formatSigned } from "../lib/format.mjs";
import { systemName } from "./challenges.mjs";

export function lessonCards(challenge, actual) {
  const name = systemName(challenge.system);
  const swings = challenge.units
    .map((unit) => ({
      name: unit.name,
      delta: (actual[unit.id] || 0) - unit.fptp,
      model: actual[unit.id] || 0,
      fptp: unit.fptp,
      votes: unit.votes,
    }))
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const gained = swings.find((row) => row.delta > 0);
  const lost = swings.find((row) => row.delta < 0);
  const cards = [
    {
      title: `How ${name} fills the benches`,
      body:
        challenge.system === "sainte-lague"
          ? "Divide each list's votes by 1, then 3, then 5, and so on through the odd numbers. The 650 largest results each take a seat. A list's seats are how many of its results made that top group."
          : "Divide each list's votes by 1, then 2, then 3, and so on. The largest results take the seats, one at a time, until the House is full. A list's seats are how many of its results made the winning group.",
    },
  ];

  if (challenge.fictional) {
    cards.push({
      title: "Why the night's result is a poor guide",
      body: "The 'seats won on the night' in this round are made up, and they do not follow the votes. A list can take most of the benches while another list with a solid share is left short. The formula ignores constituencies and follows votes instead.",
    });
  } else if (gained && lost) {
    cards.push({
      title: "Same votes, a different shape",
      body: `${lost.name} finishes this model on ${formatSigned(lost.delta)} seats compared with First Past the Post. ${gained.name} finishes on ${formatSigned(gained.delta)}. Vote share and constituency wins are different things: a list can come second in many places and still have a large pile of votes.`,
    });
  }

  cards.push({
    title: "A national list is a simplification",
    body: "This puzzle treats the whole United Kingdom as one constituency and uses no electoral threshold. Real proportional systems are often regional. Regions, thresholds and the choice of formula all move seats. This is an illustration, not the only possible parliament.",
  });

  if (challenge.compareFrom) {
    cards.push({
      title: "Why the other formula disagrees",
      body: "D'Hondt divides by 1, 2, 3, 4. Sainte-Laguë divides by 1, 3, 5, 7. The odd-number divisors give slightly more room to smaller lists, so some seats move even though the votes have not changed.",
    });
  } else {
    cards.push({
      title: "Another formula would move some seats",
      body: "D'Hondt and Sainte-Laguë use the same votes and a different sequence of divisors. Later puzzles ask you to spot those moves. Neither result is a reward for a party. It is just a different rule.",
    });
  }

  if (challenge.id === "full-2024" || challenge.id === "ge2019") {
    const speaker = challenge.units.find((unit) => unit.kind === "speaker");
    const independentWinners = challenge.units.filter((unit) => unit.kind === "independent" && unit.fptp > 0);
    if (speaker) {
      cards.push({
        title: "Winning a constituency is not the same as winning a list seat",
        body: `${speaker.name} won a constituency with ${formatNumber(speaker.votes)} votes. Under a national list, a seat needs a quotient that reaches the top ${challenge.seats}. A personal vote that is large in one place can still be too small for a seat in a 650-member national model. ${independentWinners.length} independent winners are each kept as their own list, not added together.`,
      });
    }
  }

  return cards;
}
