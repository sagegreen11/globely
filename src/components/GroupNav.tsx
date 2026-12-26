"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["", "Home"],
  ["together", "Together"],
  ["vote", "Vote"],
  ["chat", "Chat"],
  ["plan", "Plan"],
  ["budget", "Budget"],
  ["scrapbook", "Scrapbook"],
  ["journal", "Journal"],
  ["gallery", "Gallery"],
  ["map", "Map"],
  ["recap", "Recap"],
] as const;

export function GroupNav({ id }: { id: string }) {
  const pathname = usePathname();
  return (
    <nav className="tabs">
      {LINKS.map(([slug, label]) => {
        const href = slug ? `/g/${id}/${slug}` : `/g/${id}`;
        const active = slug ? pathname.startsWith(href) : pathname === href;
        return (
          <Link key={label} className={active ? "active" : ""} href={href}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
