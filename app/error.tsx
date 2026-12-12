"use client";
export default function Failure({ reset }: { reset: () => void }) {
  return (
    <article>
      <h2>Unable to load this page</h2>
      <button onClick={reset}>Try again</button>
    </article>
  );
}
