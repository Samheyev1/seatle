import { useState } from "react";
import { Link } from "react-router-dom";
import { listChallenges } from "../game/challenges.mjs";
import { dailyChallengeId, formatDateKey } from "../lib/daily.mjs";
import { averageScore, loadStats } from "../lib/storage.mjs";

export function Home() {
  const challenges = listChallenges();
  const daily = dailyChallengeId();
  const today = challenges.find((item) => item.id === daily.id);
  const [stats] = useState(() => loadStats());
  const average = averageScore(stats);
  const practice = challenges.filter((item) => item.lane === "practice");
  const history = challenges.filter((item) => item.lane === "history" || item.id === "full-2024");
  const compare = challenges.filter((item) => item.lane === "compare" || item.id === "compare-2024");

  return (
    <div className="home">
      <section className="hero">
        <p className="kicker">A number puzzle about seats</p>
        <h1>Same votes. Different Parliament.</h1>
        <p className="lede">Can you work out how an election's votes would fill the House under proportional representation?</p>
      </section>

      {today ? (
        <Link className="daily-card" to={`/play/${today.id}`}>
          <span>Daily challenge · {formatDateKey(daily.key)}</span>
          <strong>{today.title}</strong>
          <em>{today.summary}</em>
        </Link>
      ) : null}

      <section>
        <h2>Practice</h2>
        <ol className="path">
          {practice.map((item) => {
            const best = stats.byChallenge[item.id]?.best;
            return (
              <li key={item.id}>
                <Link to={`/play/${item.id}`}>
                  <span className="level-no">{item.level}</span>
                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.summary}</small>
                  </span>
                  {best != null ? <em>Best {best}</em> : <em>New</em>}
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <section>
        <h2>Historical elections</h2>
        <div className="choice-grid">
          {history.map((item) => (
            <Link key={item.id} to={`/play/${item.id}`}>
              <strong>{item.title}</strong>
              <small>{item.summary}</small>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2>System comparison</h2>
        <div className="choice-grid">
          {compare.map((item) => (
            <Link key={item.id} to={`/play/${item.id}`}>
              <strong>{item.title}</strong>
              <small>{item.summary}</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="stats-row" aria-label="Your record, stored on this device">
        <div>
          <strong>{stats.streak}</strong>
          <span>day streak</span>
        </div>
        <div>
          <strong>{stats.gamesPlayed}</strong>
          <span>played</span>
        </div>
        <div>
          <strong>{stats.bestAccuracy ?? "–"}</strong>
          <span>best</span>
        </div>
        <div>
          <strong>{average ?? "–"}</strong>
          <span>average</span>
        </div>
      </section>

      <section className="panel about-strip">
        <h2>What you are working out</h2>
        <p>
          First Past the Post elects one person in each constituency. Seatle asks how those same votes would fill the House if the whole country were one multi-member constituency. The first puzzles use D'Hondt. A later puzzle switches the divisors to Sainte-Laguë. No account is required. Your streak and scores stay in this browser.
        </p>
      </section>
    </div>
  );
}
