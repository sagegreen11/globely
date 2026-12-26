"use client";

import { useEffect, useState } from "react";

type Fish = { id: number; top: number; delay: number; duration: number; flip: boolean; hue: string };

function school(): Fish[] {
  return [
    { id: 1, top: 38, delay: 0.4, duration: 16, flip: false, hue: "#e27d6a" },
    { id: 2, top: 74, delay: 7.2, duration: 18, flip: true, hue: "#e0b15a" },
  ];
}

export function KoiSwim() {
  const [fish, setFish] = useState<Fish[]>([]);

  useEffect(() => {
    setFish(school());
    const timer = window.setInterval(() => {
      setFish(school().map((item) => ({ ...item, delay: item.delay + Math.random() * 2 })));
    }, 22000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="koi-layer" aria-hidden="true">
      {fish.map((item) => (
        <svg
          key={`${item.id}-${item.delay}`}
          className={`koi-fish ${item.flip ? "from-right" : "from-left"}`}
          viewBox="0 0 64 28"
          style={{
            top: `${item.top}%`,
            animationDelay: `${item.delay}s`,
            animationDuration: `${item.duration}s`,
          }}
        >
          <ellipse cx="30" cy="14" rx="18" ry="8" fill={item.hue} />
          <path d="M46 14c8-6 14-4 16 0-2 4-8 6-16 0z" fill={item.hue} />
          <path d="M22 8c2-6 8-7 10-2" fill="#fff8ea" opacity="0.7" />
          <circle cx="18" cy="13" r="1.6" fill="#1e3a4c" />
          <path d="M28 18c6 2 12 1 16-2" fill="none" stroke="#fffdf7" strokeWidth="1.4" opacity="0.55" />
        </svg>
      ))}
    </div>
  );
}
