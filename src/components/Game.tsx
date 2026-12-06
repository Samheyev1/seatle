import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Parliament } from "./Parliament";
import { SeatEditor } from "./SeatEditor";
import { Reveal } from "./Reveal";
import { allocate } from "../lib/allocate.mjs";
import { scorePrediction } from "../lib/score.mjs";
import { dailyChallengeId, formatDateKey } from "../lib/daily.mjs";
import { loadStats, recordResult } from "../lib/storage.mjs";
import { formatNumber, starsText } from "../lib/format.mjs";
import { getChallenge, isOnMainList, listChallenges, systemName } from "../game/challenges.mjs";

export function Game({ challengeId, embed = false }: { challengeId: string; embed?: boolean }) {
  const challenge = useMemo(() => getChallenge(challengeId), [challengeId]);
  const daily = useMemo(() => dailyChallengeId(), []);
  const [phase, setPhase] = useState<"study" | "predict" | "reveal">("study");
  const [predictions, setPredictions] = useState<Record<string, number>>({});
  const [statsVersion, setStatsVersion] = useState(0);

  useEffect(() => {
    setPhase("study");
    setPredictions({});
  }, [challengeId]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [phase, challengeId]);

  useEffect(() => {
    if (!embed) return;
    const post = () => {
      window.parent?.postMessage({ source: "seatle", type: "resize", height: document.documentElement.scrollHeight }, "*");
    };
    post();
    const observer = new ResizeObserver(post);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [embed, phase, challengeId]);

  const allocation = useMemo(() => {
    if (!challenge) return null;
    return allocate(challenge.units, challenge.seats, challenge.system);
  }, [challenge]);

  if (!challenge || !allocation) {
    return (
      <section className="panel">
        <h1>That puzzle is not on the board</h1>
        <Link to={embed ? "/embed" : "/"}>Back to Seatle</Link>
      </section>
    );
  }

  const fptpSeats = Object.fromEntries(challenge.units.map((unit) => [unit.id, unit.fptp]));
  const mainUnits = challenge.units.filter((unit) => isOnMainList(unit, challenge.focus));
  const hiddenUnits = challenge.units.filter((unit) => !isOnMainList(unit, challenge.focus));
  const placed = challenge.units.reduce((sum, unit) => sum + (predictions[unit.id] || 0), 0);
  const gap = challenge.seats - placed;
  const compareSeats = challenge.compareFrom && challenge.election ? challenge.election.dhondt : null;
  const score = scorePrediction(challenge.units, allocation.seatsById, predictions, challenge.seats);
  const others = listChallenges().filter((item) => item.id !== challenge.id);
  const puzzle = challenge;

  function setSeat(id: string, value: number) {
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(puzzle.seats, Math.round(value)));
    setPredictions((current) => ({ ...current, [id]: next }));
  }

  function submit() {
    if (placed !== puzzle.seats) return;
    recordResult(loadStats(), puzzle.id, score.accuracy, daily);
    setStatsVersion((value) => value + 1);
    if (embed) {
      window.parent?.postMessage(
        {
          source: "seatle",
          type: "result",
          challengeId: puzzle.id,
          accuracy: score.accuracy,
          stars: score.stars,
          absoluteError: score.absoluteError,
        },
        "*",
      );
    }
    setPhase("reveal");
  }

  async function share() {
    const text = [
      `Seatle · ${formatDateKey(daily.key)}`,
      `${puzzle.title} · ${systemName(puzzle.system)}`,
      `Accuracy ${score.accuracy} · ${starsText(score.stars)}`,
      `Absolute error ${score.absoluteError}`,
      "Same votes. Different Parliament.",
    ].join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ title: "Seatle", text });
        return "Shared.";
      }
      await navigator.clipboard.writeText(text);
      return "Copied. Paste it anywhere.";
    } catch {
      return text;
    }
  }

  const modelLine = challenge.fictional
    ? "Practice numbers. These parties are not real, and the 'seats won on the night' are invented."
    : `National ${systemName(challenge.system)}. The whole UK is one constituency. No electoral threshold. Illustrative only.`;

  return (
    <div className={embed ? "game embed-game" : "game"} data-stats-version={statsVersion}>
      <header className="game-intro">
        {embed ? <p className="wordmark static">Seatle</p> : null}
        <p className="kicker">{challenge.kicker}</p>
        <h1>{challenge.title}</h1>
        <p className="lede">{challenge.summary}</p>
        <p className="model-line">{modelLine}</p>
      </header>

      {phase === "study" ? (
        <section className="study">
          <div className="chamber-card">
            <h2>The seats won on the night</h2>
            <Parliament units={challenge.units} seatsById={fptpSeats} total={challenge.seats} title="Seats won on the night" />
            <p className="bench-caption">
              {formatNumber(challenge.totalVotes)} votes · {challenge.seats} seats · {challenge.units.length} lists in this puzzle
            </p>
          </div>
          <div className="study-facts">
            {challenge.units
              .filter((unit) => unit.fptp > 0 || unit.votes / challenge.totalVotes >= 0.01)
              .map((unit) => (
                <p key={unit.id}>
                  <i style={{ background: unit.color }} />
                  <strong>{unit.name}</strong>
                  <span>
                    {formatNumber(unit.votes)} votes · {unit.fptp} {unit.fptp === 1 ? "seat" : "seats"}
                  </span>
                </p>
              ))}
          </div>
          {challenge.roundTo ? (
            <p className="note">
              Votes here are rounded to the nearest {formatNumber(challenge.roundTo)}. Lists under{" "}
              {formatNumber(challenge.minimumVotes || 0)} votes are left out unless they won a constituency. The later challenges put every ballot back.
            </p>
          ) : null}
          {challenge.election ? (
            <details className="notes">
              <summary>How these lists were classified</summary>
              {challenge.election.classificationNotes.map((note) => (
                <p key={note}>{note}</p>
              ))}
              <p className="source">
                Source: {challenge.election.source.candidateFile}. Retrieved {challenge.election.source.retrieved}.
              </p>
            </details>
          ) : null}
          <button type="button" className="primary" onClick={() => setPhase("predict")}>
            Predict the {systemName(challenge.system)} seats
          </button>
        </section>
      ) : null}

      {phase === "predict" ? (
        <section className="predict">
          <div className="play-layout">
            <div className="chamber-card sticky-chamber">
              <h2>Your parliament</h2>
              <Parliament units={challenge.units} seatsById={predictions} total={challenge.seats} title="Your predicted parliament" />
              <div className="quick-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setPredictions(Object.fromEntries(challenge.units.map((unit) => [unit.id, unit.fptp])))}
                >
                  Begin from the night's seats
                </button>
                <button type="button" className="text-button" onClick={() => setPredictions({})}>
                  Clear
                </button>
              </div>
            </div>
            <SeatEditor
              units={mainUnits}
              hiddenUnits={hiddenUnits}
              predictions={predictions}
              totalVotes={challenge.totalVotes}
              totalSeats={challenge.seats}
              compareSeats={compareSeats}
              compareLabel="D'Hondt"
              onChange={setSeat}
            />
          </div>
          <div className={`dock ${gap === 0 ? "ready" : "waiting"}`}>
            <div>
              <strong>
                {placed} / {challenge.seats}
              </strong>
              <span>
                {gap === 0 ? "Ready to settle." : gap > 0 ? `${gap} still to place` : `${Math.abs(gap)} over. Remove some.`}
              </span>
            </div>
            <button type="button" className="primary" disabled={gap !== 0} onClick={submit}>
              Settle the benches
            </button>
          </div>
        </section>
      ) : null}

      {phase === "reveal" ? (
        <Reveal
          challenge={challenge}
          predictions={predictions}
          actual={allocation.seatsById}
          score={score}
          steps={allocation.steps}
          onAgain={() => {
            setPredictions({});
            setPhase("predict");
          }}
          onShare={share}
        />
      ) : null}

      {embed ? (
        <details className="notes embed-switch">
          <summary>Change puzzle</summary>
          <div className="link-stack">
            {others.map((item) => (
              <Link key={item.id} to={`/embed/${item.id}`}>
                {item.title}
              </Link>
            ))}
          </div>
        </details>
      ) : phase !== "predict" ? (
        <p className="back-link">
          <Link to="/">All puzzles</Link>
        </p>
      ) : null}
    </div>
  );
}
