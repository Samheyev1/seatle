import { useMemo, useState } from "react";
import { formatNumber, formatShare } from "../lib/format.mjs";

type Unit = {
  id: string;
  name: string;
  short: string;
  color: string;
  votes: number;
  fptp: number;
  kind: string;
  constituency?: string | null;
  ballotVotes?: Record<string, number>;
};

export function SeatEditor({
  units,
  hiddenUnits,
  predictions,
  totalVotes,
  totalSeats,
  compareSeats,
  compareLabel,
  onChange,
}: {
  units: Unit[];
  hiddenUnits: Unit[];
  predictions: Record<string, number>;
  totalVotes: number;
  totalSeats: number;
  compareSeats?: Record<string, number> | null;
  compareLabel?: string;
  onChange: (id: string, value: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [hiddenQuery, setHiddenQuery] = useState("");
  const [hiddenOpen, setHiddenOpen] = useState(false);
  const shown = useMemo(() => filterUnits(units, query), [units, query]);
  const hiddenShown = useMemo(() => filterUnits(hiddenUnits, hiddenQuery), [hiddenUnits, hiddenQuery]);
  const hiddenPlaced = hiddenUnits.reduce((sum, unit) => sum + (predictions[unit.id] || 0), 0);

  return (
    <div className="editor">
      <label className="search">
        <span>Find a list</span>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Party or candidate" />
      </label>
      <div className="party-list">
        {shown.map((unit) => (
          <PartyRow
            key={unit.id}
            unit={unit}
            value={predictions[unit.id] || 0}
            totalVotes={totalVotes}
            totalSeats={totalSeats}
            compare={compareSeats ? compareSeats[unit.id] || 0 : null}
            compareLabel={compareLabel}
            onChange={onChange}
          />
        ))}
        {shown.length === 0 ? <p className="empty-note">No list matches that search.</p> : null}
      </div>
      {hiddenUnits.length > 0 ? (
        <details className="hidden-lists" onToggle={(event) => setHiddenOpen(event.currentTarget.open)}>
          <summary>
            {hiddenUnits.length} other lists, each kept separate
            <small>{hiddenPlaced === 0 ? "Currently 0 seats" : `${hiddenPlaced} seats placed here`}</small>
          </summary>
          <p className="note">
            These candidates and small parties are in the model. They are not added together. Leaving them at 0 means you think none of them wins a seat.
          </p>
          <label className="search">
            <span>Search the other lists</span>
            <input value={hiddenQuery} onChange={(event) => setHiddenQuery(event.target.value)} placeholder="Name" />
          </label>
          {hiddenOpen ? (
            <div className="party-list">
            {hiddenShown.map((unit) => (
              <PartyRow
                key={unit.id}
                unit={unit}
                value={predictions[unit.id] || 0}
                totalVotes={totalVotes}
                totalSeats={totalSeats}
                compare={compareSeats ? compareSeats[unit.id] || 0 : null}
                compareLabel={compareLabel}
                onChange={onChange}
              />
            ))}
            </div>
          ) : null}
        </details>
      ) : null}
    </div>
  );
}

function PartyRow({
  unit,
  value,
  totalVotes,
  totalSeats,
  compare,
  compareLabel,
  onChange,
}: {
  unit: Unit;
  value: number;
  totalVotes: number;
  totalSeats: number;
  compare: number | null;
  compareLabel?: string;
  onChange: (id: string, value: number) => void;
}) {
  const extraNames = Object.keys(unit.ballotVotes || {}).filter((name) => name !== unit.name);
  return (
    <article className="party-row">
      <span className="swatch" style={{ background: unit.color }} aria-hidden="true" />
      <div className="party-copy">
        <h3>{unit.name}</h3>
        {unit.kind !== "party" && unit.constituency ? <p className="sub">{unit.constituency}</p> : null}
        {extraNames.length > 0 ? <p className="sub">Also described on ballots as {extraNames.join(", ")}</p> : null}
        <p className="meta">
          <span>{formatShare(unit.votes, totalVotes)}</span>
          <span>{formatNumber(unit.votes)} votes</span>
          <span>{unit.fptp} FPTP</span>
          {compare !== null ? (
            <span>
              {compareLabel} {compare}
            </span>
          ) : null}
        </p>
      </div>
      <div className="stepper">
        <button type="button" aria-label={`Remove one seat from ${unit.name}`} onClick={() => onChange(unit.id, value - 1)} disabled={value <= 0}>
          −
        </button>
        <input
          aria-label={`${unit.name} predicted seats`}
          inputMode="numeric"
          value={value}
          onChange={(event) => onChange(unit.id, Number(event.target.value))}
          onFocus={(event) => event.currentTarget.select()}
        />
        <button
          type="button"
          aria-label={`Add one seat to ${unit.name}`}
          onClick={() => onChange(unit.id, value + 1)}
          disabled={value >= totalSeats}
        >
          +
        </button>
      </div>
    </article>
  );
}

function filterUnits(units: Unit[], query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return units;
  return units.filter((unit) => {
    const haystack = `${unit.name} ${unit.short} ${unit.constituency || ""}`.toLowerCase();
    return haystack.includes(needle);
  });
}
