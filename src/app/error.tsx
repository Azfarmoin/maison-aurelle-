"use client";
export default function Err({ reset }: { error: Error; reset: () => void }) { return <div className="wrap py-24"><p className="t-micro text-signal">Something went wrong</p><h1 className="t-xl mt-3">We couldn’t load this page.</h1><button onClick={reset} className="btn btn-solid mt-8">Try again</button></div>; }
