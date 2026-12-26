"use client";

import { useEffect, useState } from "react";

export function LoadingScreen() {
  const [phase, setPhase] = useState<"show" | "leave" | "gone">("show");

  useEffect(() => {
    if (sessionStorage.getItem("globe-entered") === "1") {
      setPhase("gone");
      return;
    }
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

  if (phase === "gone") return null;

  return (
    <div className={`globe-loader ${phase === "leave" ? "is-leaving" : ""}`} role="status" aria-live="polite" aria-label="Globe is opening">
      <svg className="loader-earth" viewBox="0 0 280 220" aria-hidden="true">
        <ellipse cx="140" cy="198" rx="62" ry="10" fill="rgba(30,58,76,0.12)" />
        <g className="loader-globe">
          <circle cx="140" cy="112" r="68" fill="#7eb7c9" />
          <circle cx="140" cy="112" r="68" fill="none" stroke="#1e3a4c" strokeWidth="4" />
          <path d="M92 86c18-8 28 6 22 18-8 14-28 10-30-2 0-8 2-12 8-16z" fill="#3f8f78" />
          <path d="M148 78c16-4 34 8 30 22-4 12-22 14-32 6-8-8-8-22 2-28z" fill="#2f6f62" />
          <path d="M118 128c14-6 28 4 24 16-4 12-22 14-30 4-6-8-4-16 6-20z" fill="#4c9a72" />
          <path d="M168 136c10 2 16 12 10 20-8 8-22 4-24-6 0-8 6-16 14-14z" fill="#3f8f78" />
          <path d="M108 70c10 4 8 12 0 14" fill="none" stroke="#d7eef4" strokeWidth="4" strokeLinecap="round" />
          <circle cx="118" cy="104" r="4" fill="#1e3a4c" />
          <circle cx="158" cy="104" r="4" fill="#1e3a4c" />
          <path d="M124 122c8 8 20 8 28 0" fill="none" stroke="#1e3a4c" strokeWidth="3" strokeLinecap="round" />
        </g>
        <path id="globe-flight" className="loader-path" d="M28 168 C 78 48, 198 42, 252 96" fill="none" stroke="#245a78" strokeWidth="2.4" strokeDasharray="3 8" strokeLinecap="round" />
        <g className="loader-plane">
          <g transform="scale(1.45)">
            <path d="M-10 -3l18-3 7-11 4 1-4 10 12 2v4l-13 1-4 10-4-1 3-9-18 1z" fill="#fffdf7" stroke="#1e3a4c" strokeWidth="1.4" />
          </g>
          <animateMotion dur="2.2s" repeatCount="indefinite" rotate="auto">
            <mpath href="#globe-flight" />
          </animateMotion>
        </g>
      </svg>
      <p className="loader-word">GLOBE</p>
      <span className="loader-stamp" aria-hidden="true">depart</span>
    </div>
  );
}
