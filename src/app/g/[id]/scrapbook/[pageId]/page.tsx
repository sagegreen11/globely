"use client";

import { useParams } from "next/navigation";
import { GroupNav } from "@/components/GroupNav";
import { ScrapEditor } from "@/components/ScrapEditor";
import { Shell } from "@/components/Shell";

export default function ScrapbookPage() {
  const { id, pageId } = useParams<{ id: string; pageId: string }>();
  return (
    <Shell>
      <main className="page stack trip-leaf">
        <GroupNav id={id} />
        <ScrapEditor groupId={id} pageId={pageId} />
      </main>
    </Shell>
  );
}
