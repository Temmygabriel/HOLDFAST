"use client";
// app/page.tsx
// Thin wrapper only — keeps genlayer-js out of SSR.
// All logic lives in App.tsx.

import dynamic from "next/dynamic";

const App = dynamic(() => import("./App"), { ssr: false });

export default function Page() {
  return <App />;
}
