"use client";
export default function Error({ reset }: { reset: () => void }) {
  return (<div className="wrap py-20 text-center"><h1 className="mb-6 text-3xl">Something went wrong</h1><button onClick={reset} className="btn">Try again</button></div>);
}
