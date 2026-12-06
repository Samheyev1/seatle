import { useEffect, useMemo, useState } from "react";
import { Parliament } from "./Parliament";
import { lessonCards } from "../game/lessons.mjs";
import { systemName } from "../game/challenges.mjs";
import { SCORING_COPY } from "../lib/score.mjs";
import { formatNumber, formatShare, formatSigned, starsText } from "../lib/format.mjs";

type Unit = {
  id: string;
  name: string;
  color: string;
  votes: number;
  fptp: number;
  kind: string;
};

type Score = {
  absoluteError: number;
  averageError: number;
  exactMatches: number;
  lists: number;
  accuracy: number;
  stars: number;
};

export function Reveal({
  challenge,
  predictions,
  actual,
  score,
  steps,
  onAgain,
  onShare,
}: {
  challenge: {
    id: string;
    title: string;
    seats: number;
    system: string;
    fictional: boolean;
    compareFrom?: string;
    answerLabel: string;
    totalVotes: number;
    units: Unit[];
  };
  predictions: Record<string, number>;
  actual: Record<string, number>;
  score: Score;
  steps: { seat: number; name: string; votes: number; divisor: number }[];
  onAgain: () => void;
  onShare: () => Promise<string>;
}) {
  const [view, setView] = useState<"fptp" | "you" | "model">("fptp");
  const [shared, setShared] = useState("");

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setView("model");
      return;
    }
    const timer = window.setTimeout(() => setView("model"), 800);
    return () => window.clearTimeout(timer);
  }, []);

  const fptp = useMemo(() => Object.fromEntries(challenge.units.map((unit) => [unit.id, unit.fptp])), [challenge.units]);
  const shown = view === "fptp" ? fptp : view === "you" ? predictions : actual;
  const cards = lessonCards(challenge, actual);
  const rows = challenge.units
    .map((unit) => ({
      unit,
      pred: predictions[unit.id] || 0,
      model: actual[unit.id] || 0,
      miss: Math.abs((actual[unit.id] || 0) - (predictions[unit.id] || 0)),
      swing: (actual[unit.id] || 0) - unit.fptp,
    }))
    .filter((row) => row.unit.fptp > 0 || row.model > 0 || row.pred > 0 || row.unit.votes / challenge.totalVotes >= 0.004)
    .sort((a, b) => b.model - a.model || b.unit.votes - a.unit.votes);

  const misses = [...rows].filter((row) => row.miss > 0).sort((a, b) => b.miss - a.miss).slice(0, 5);
  const ladder = challenge.units.length <= 6 ? steps.slice(0, 8) : [];
  const last = steps[steps.length - 1];

  function replay() {
    setView("fptp");
    window.setTimeout(() => setView("model"), 80);
  }

  return (
    <section className="reveal">
      <div className="score-hero">
        <p className="kicker">{challenge.answerLabel}</p>
        <p className="accuracy">
          {score.accuracy}
          <small>accuracy</small>
        </p>
        <p className="stars" aria-label={`${score.stars} out of 5 stars`}>
          {starsText(score.stars)}
        </p>
        <dl className="score-grid">
          <div>
            <dt>Absolute error</dt>
            <dd>{score.absoluteError}</dd>
          </div>
          <div>
            <dt>Average per list</dt>
            <dd>{score.averageError}</dd>
          </div>
          <div>
            <dt>Exact lists</dt>
            <dd>
              {score.exactMatches}/{score.lists}
            </dd>
          </div>
        </dl>
      </div>

      <div className="chamber-card">
        <div className="view-switch" role="tablist" aria-label="Parliament to show">
          {(
            [
              ["fptp", "First Past the Post"],
              ["you", "Your prediction"],
              ["model", challenge.answerLabel],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} className={view === id ? "on" : ""} onClick={() => setView(id)}>
              {label}
            </button>
          ))}
        </div>
        <Parliament units={challenge.units} seatsById={shown} total={challenge.seats} title={view === "you" ? "Your prediction" : view === "fptp" ? "First Past the Post" : challenge.answerLabel} />
        <button type="button" className="text-button" onClick={replay}>
          Watch the benches change
        </button>
      </div>

      <div className="result-list">
        {rows.map((row) => (
          <article key={row.unit.id} className="result-card">
            <header>
              <span className="swatch" style={{ background: row.unit.color }} />
              <h3>{row.unit.name}</h3>
            </header>
            <div className="share-bars" aria-hidden="true">
              <Bar label="Votes" value={row.unit.votes / challenge.totalVotes} color={row.unit.color} />
              <Bar label="This model" value={row.model / challenge.seats} color={row.unit.color} />
            </div>
            <p className="meta">
              <span>Votes {formatShare(row.unit.votes, challenge.totalVotes)}</span>
              <span>FPTP {row.unit.fptp}</span>
              <span>You {row.pred}</span>
              <span>
                {systemName(challenge.system)} {row.model}
              </span>
            </p>
            <p className={row.miss === 0 ? "delta good" : "delta"}>
              {row.miss === 0 ? "Exact" : `${row.miss} away from the model`}
              {row.swing !== 0 ? ` · ${formatSigned(row.swing)} compared with FPTP` : ""}
            </p>
          </article>
        ))}
      </div>

      {misses.length > 0 ? (
        <section className="panel">
          <h2>Where the seats slipped</h2>
          <ul>
            {misses.map((row) => (
              <li key={row.unit.id}>
                {row.unit.name}: you said {row.pred}, the model gives {row.model}.
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="panel">
          <h2>Every list matches</h2>
          <p>The benches you built are the same as the model.</p>
        </section>
      )}

      {ladder.length > 0 ? (
        <section className="panel">
          <h2>The first seats, as quotients</h2>
          <ol className="ladder">
            {ladder.map((step) => (
              <li key={step.seat}>
                <span>Seat {step.seat}</span>
                <strong>{step.name}</strong>
                <em>
                  {formatNumber(step.votes)} ÷ {step.divisor}
                </em>
              </li>
            ))}
          </ol>
        </section>
      ) : last ? (
        <section className="panel">
          <h2>The last seat</h2>
          <p>
            Seat {last.seat} went to {last.name}, from {formatNumber(last.votes)} votes divided by {last.divisor}. Lists below that quotient wait for another formula, or a smaller House.
          </p>
        </section>
      ) : null}

      <section className="lessons">
        {cards.map((card) => (
          <article key={card.title} className="panel">
            <h2>{card.title}</h2>
            <p>{card.body}</p>
          </article>
        ))}
        <article className="panel">
          <h2>{SCORING_COPY.headline}</h2>
          <p>{SCORING_COPY.body}</p>
        </article>
      </section>

      <div className="end-actions">
        <button
          type="button"
          className="primary"
          onClick={async () => {
            const message = await onShare();
            setShared(message);
          }}
        >
          Share result
        </button>
        <button type="button" className="secondary" onClick={onAgain}>
          Try this puzzle again
        </button>
      </div>
      {shared ? <p className="shared-note">{shared}</p> : null}
    </section>
  );
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  const width = `${Math.max(0, Math.min(100, value * 100))}%`;
  return (
    <div className="bar-row">
      <span>{label}</span>
      <span className="track">
        <span style={{ width, background: color }} />
      </span>
    </div>
  );
}
