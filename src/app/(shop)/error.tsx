"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <div className="wrap py-28 text-center"><h1 className="text-4xl font-semibold sm:text-5xl">Something went wrong.</h1><p className="mt-4 text-muted">Nothing was charged by this page. Try again in a moment.</p><button onClick={reset} className="btn-primary mt-8">Try Again</button></div>;
}
