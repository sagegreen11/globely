"use client";

import { useEffect, useState } from "react";

type Fish = { id: number; top: number; delay: number; duration: number; flip: boolean; hue: string; spot: string };

function school(): Fish[] {
  return [
    { id: 1, top: 34, delay: 0.6, duration: 18, flip: false, hue: "#e27d6a", spot: "#fff8ea" },
    { id: 2, top: 68, delay: 9.4, duration: 20, flip: true, hue: "#e0b15a", spot: "#f4efe4" },
  ];
}

function KoiMark({ hue, spot }: { hue: string; spot: string }) {
  return (
    <svg viewBox="0 0 120 56" aria-hidden="true">
      <path d="M78 28c14-16 28-18 36-8-6 6-8 10-6 16 8 4 10 12 2 16-10-8-20-10-32-6z" fill={hue} />
      <ellipse cx="52" cy="28" rx="30" ry="14" fill={hue} />
      <path d="M46 16c6-12 18-14 24-4-8 2-14 6-18 12z" fill={hue} />
      <path d="M40 38c4 10 16 14 24 6-8-2-14-6-18-12z" fill={hue} opacity="0.92" />
      <ellipse cx="58" cy="26" rx="10" ry="7" fill={spot} opacity="0.85" />
      <circle cx="40" cy="38" r="5" fill={spot} opacity="0.7" />
      <circle cx="30" cy="26" r="3.2" fill="#1e3a4c" />
      <circle cx="31.2" cy="25.2" r="1.1" fill="#fffdf7" />
      <path d="M24 30c4 2 8 2 12 0" fill="none" stroke="#8a3b2c" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function KoiSwim() {
  const [fish, setFish] = useState<Fish[]>([]);

  useEffect(() => {
    setFish(school());
    const timer = window.setInterval(() => {
      setFish(school().map((item) => ({ ...item, delay: item.delay + Math.random() * 2 })));
    }, 28000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="koi-layer" aria-hidden="true">
      {fish.map((item) => (
        <div
          key={`${item.id}-${item.delay}`}
          className={`koi-fish ${item.flip ? "from-right" : "from-left"}`}
          style={{
            top: `${item.top}%`,
            animationDelay: `${item.delay}s`,
            animationDuration: `${item.duration}s`,
          }}
        >
          <KoiMark hue={item.hue} spot={item.spot} />
        </div>
      ))}
    </div>
  );
}
