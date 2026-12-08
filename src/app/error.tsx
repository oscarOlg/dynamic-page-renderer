"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-muted">The page could not be loaded. Please try again.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 min-h-11 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-dark"
      >
        Try again
      </button>
    </main>
  );
}
