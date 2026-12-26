"use client";

import { useEffect, useState } from "react";
import { DESTINATIONS } from "@/data/destinations";

export function LoadingScreen() {
  const [phase, setPhase] = useState<"boot" | "show" | "leave" | "gone">("boot");

  useEffect(() => {
    if (sessionStorage.getItem("globe-entered") === "1") {
      setPhase("gone");
      return;
    }
    setPhase("show");
    const leave = window.setTimeout(() => setPhase("leave"), 2200);
    const gone = window.setTimeout(() => {
      sessionStorage.setItem("globe-entered", "1");
      setPhase("gone");
    }, 2900);
    return () => {
      window.clearTimeout(leave);
      window.clearTimeout(gone);
    };
  }, []);

  if (phase === "boot" || phase === "gone") return null;

  return (
    <div className={`globe-loader ${phase === "leave" ? "is-leaving" : ""}`} role="status" aria-live="polite" aria-label="Globe is opening">
      <figure className="loader-print">
        <span className="washi" aria-hidden="true" />
        <img src={DESTINATIONS[0].photo} alt="" />
        <figcaption>opening the journal</figcaption>
      </figure>
      <p className="loader-word">Globe</p>
      <p className="annotation">coast, vote, and photographs</p>
    </div>
  );
}
