"use client";
export default function ErrorBoundary({ reset }: { reset: () => void }) {
  return (
    <main className="history-page">
      <h1>Unable to display this page</h1>
      <p>Try loading this view again.</p>
      <button className="button primary" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
