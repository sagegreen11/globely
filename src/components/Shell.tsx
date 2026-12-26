"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Me = {
  profile: { display_name: string; onboarded: boolean; photo_id: string | null };
  unread: number;
};

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Me>("/api/me")
      .then((data) => {
        setMe(data);
        if (!data.profile.onboarded && pathname !== "/onboarding") router.replace("/onboarding");
      })
      .catch((err: Error) => setError(err.message));
  }, [pathname, router]);

  return (
    <div className="shell">
      <header className="topbar">
        <Link className="brand" href="/">
          Glo<span>be</span>
        </Link>
        <nav className="nav">
          <Link className={pathname === "/" ? "active" : ""} href="/">Home</Link>
          <Link className={pathname.startsWith("/discover") ? "active" : ""} href="/discover">Discover</Link>
          <Link className={pathname.startsWith("/groups") ? "active" : ""} href="/groups">Groups</Link>
          <Link className={pathname === "/notes" ? "active" : ""} href="/notes">
            Notes{me?.unread ? ` (${me.unread})` : ""}
          </Link>
          <Link className={pathname === "/profile" ? "active" : ""} href="/profile">
            {me?.profile.display_name ?? "Profile"}
          </Link>
        </nav>
      </header>
      {error ? <p className="page notice error">{error}</p> : null}
      {children}
      <nav className="bottom">
        <Link href="/">Home</Link>
        <Link href="/discover">Discover</Link>
        <Link href="/groups">Groups</Link>
        <Link href="/profile">You</Link>
      </nav>
    </div>
  );
}
