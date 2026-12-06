import { Link, Route, Routes, useParams } from "react-router-dom";
import { Shell } from "./components/Shell";
import { Home } from "./components/Home";
import { Game } from "./components/Game";
import { Diagnostics } from "./components/Diagnostics";
import { dailyChallengeId } from "./lib/daily.mjs";

export function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Shell>
            <Home />
          </Shell>
        }
      />
      <Route
        path="/play/:id"
        element={
          <Shell>
            <Play />
          </Shell>
        }
      />
      <Route
        path="/diagnostics"
        element={
          <Shell>
            <Diagnostics />
          </Shell>
        }
      />
      <Route path="/embed" element={<Embed />} />
      <Route path="/embed/:id" element={<Embed />} />
      <Route
        path="*"
        element={
          <Shell>
            <section className="panel">
              <h1>This page is empty</h1>
              <Link to="/">Return to Seatle</Link>
            </section>
          </Shell>
        }
      />
    </Routes>
  );
}

function Play() {
  const { id } = useParams();
  return <Game challengeId={id || "warm-up"} />;
}

function Embed() {
  const { id } = useParams();
  const challengeId = id || dailyChallengeId().id;
  return (
    <main className="embed-main">
      <Game challengeId={challengeId} embed />
    </main>
  );
}
