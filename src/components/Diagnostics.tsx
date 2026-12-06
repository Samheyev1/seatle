import catalog from "../data/generated/elections.json";
import { formatNumber, formatShare } from "../lib/format.mjs";

export function Diagnostics() {
  return (
    <div className="diagnostics">
      <p className="kicker">Developer data checks</p>
      <h1>How the benches were counted</h1>
      <p className="lede">
        This page includes the model answers. It is for checking the pipeline, not for playing. Generated {catalog.generatedAt}.
      </p>
      <section className="panel">
        <h2>Method</h2>
        <p>{catalog.method.constituency}</p>
        <p>{catalog.method.formulas.dhondt}</p>
        <p>{catalog.method.formulas.sainteLague}</p>
        <p>Threshold: none. Tie-break: {catalog.method.tieBreak}</p>
        <p>{catalog.method.comparison}</p>
      </section>
      {Object.values(catalog.elections).map((election) => {
        const dhondt = election.dhondt as Record<string, number>;
        const sainte = election.sainteLague as Record<string, number>;
        const notable = election.units.filter((unit) => unit.fptp > 0 || (dhondt[unit.id] || 0) > 0 || (sainte[unit.id] || 0) > 0);
        const passed = election.checks.filter((item) => item.ok).length;
        return (
          <section key={election.id} className="panel">
            <h2>{election.title}</h2>
            <p>
              {formatNumber(election.validVotes)} valid votes
              {election.electorate ? ` · electorate ${formatNumber(election.electorate)}` : ""}
              {election.invalidVotes ? ` · ${formatNumber(election.invalidVotes)} invalid ballots, not used in the model` : ""}
              {` · ${election.units.length} lists`}
            </p>
            <p>
              Checks passed: {passed}/{election.checks.length}. D'Hondt cutoff {election.dhondtCutoff.quotient.toFixed(2)} ({election.dhondtCutoff.name}). Next missed quotient{" "}
              {election.dhondtNext.quotient.toFixed(2)} ({election.dhondtNext.name}). Boundary tie: {election.tiedBoundary.dhondt ? "yes" : "no"}.
            </p>
            <div className="diag-table">
              {notable.map((unit) => (
                <p key={unit.id}>
                  <i style={{ background: unit.color }} />
                  <strong>{unit.name}</strong>
                  <span>
                    {formatNumber(unit.votes)} · {formatShare(unit.votes, election.validVotes)} · FPTP {unit.fptp} · D'Hondt {dhondt[unit.id] || 0} · Sainte-Laguë{" "}
                    {sainte[unit.id] || 0}
                  </span>
                </p>
              ))}
            </div>
            <details>
              <summary>Classification notes and check log</summary>
              {election.classificationNotes.map((note) => (
                <p key={note}>{note}</p>
              ))}
              <ul>
                {election.checks.map((item) => (
                  <li key={item.id}>
                    {item.ok ? "Pass" : "Fail"} · {item.id}: {item.detail}
                  </li>
                ))}
              </ul>
              <p className="source">{election.source.candidateFile}</p>
            </details>
          </section>
        );
      })}
    </div>
  );
}
