"use client";

import { useParams } from "next/navigation";
import { GroupNav } from "@/components/GroupNav";
import { ScrapEditor } from "@/components/ScrapEditor";
import { Shell } from "@/components/Shell";

export default function ScrapbookPage() {
  const { id, pageId } = useParams<{ id: string; pageId: string }>();
  return (
    <Shell>
      <main className="page stack">
        <GroupNav id={id} />
        <p className="kicker">shared page</p>
        <h1>Arrange the page</h1>
        <ScrapEditor groupId={id} pageId={pageId} />
      </main>
    </Shell>
  );
}
