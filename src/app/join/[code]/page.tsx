"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/client";

export default function JoinPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ id: string }>("/api/join", { method: "POST", body: JSON.stringify({ code: params.code }) })
      .then((data) => router.replace(`/g/${data.id}`))
      .catch((err: Error) => setError(err.message));
  }, [params.code, router]);
  return <Shell><main className="page"><h1>{error || "Joining the group…"}</h1></main></Shell>;
}
