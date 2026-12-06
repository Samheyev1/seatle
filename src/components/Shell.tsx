import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="site-header">
        <Link to="/" className="wordmark">
          <Mark />
          Seatle
        </Link>
        <p className="header-tag">Same votes. Different Parliament.</p>
      </header>
      <main>{children}</main>
      <footer className="site-footer">
        <p>Seatle is a standalone puzzle. It uses published election counts to illustrate proportional formulas.</p>
        <p className="footer-links">
          <Link to="/diagnostics">Data checks</Link>
          <a href="#embed-snippet">Embed</a>
        </p>
        <details id="embed-snippet">
          <summary>Embed this game</summary>
          <p>The embed route is only the puzzle. It does not use the host page's styles. Add your site to frame-ancestors in seatle.config.json before you rely on it.</p>
          <pre>{`<iframe
  src="${typeof window !== "undefined" ? window.location.origin : ""}${import.meta.env.BASE_URL.replace(/\/$/, "")}/embed"
  title="Seatle"
  style="width:100%;max-width:520px;height:860px;border:0;border-radius:18px"
></iframe>`}</pre>
        </details>
      </footer>
    </>
  );
}

export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M4 22c3-8 8-12 12-12s9 4 12 12" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="8" cy="20" r="1.4" fill="#2F6F62" />
      <circle cx="13" cy="15.5" r="1.4" fill="#E4003B" />
      <circle cx="19" cy="15.5" r="1.4" fill="#0087DC" />
      <circle cx="24" cy="20" r="1.4" fill="#FAA61A" />
    </svg>
  );
}
