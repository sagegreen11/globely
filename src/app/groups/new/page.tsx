"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { api, uploadPhoto } from "@/lib/client";

export default function NewGroupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [coverTone, setCoverTone] = useState("sand");
  const [pictureId, setPictureId] = useState<string>();
  const [coverId, setCoverId] = useState<string>();
  const [error, setError] = useState("");

  return (
    <Shell>
      <main className="page stack">
        <p className="kicker">new trip</p>
        <h1>Gather the group</h1>
        <form className="card padded stack" onSubmit={async (event) => {
          event.preventDefault();
          try {
            const created = await api<{ id: string }>("/api/groups", {
              method: "POST",
              body: JSON.stringify({ name, description, coverTone, pictureId, coverId }),
            });
            router.push(`/g/${created.id}`);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not create the group.");
          }
        }}>
          <label className="field">Group name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field">Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} /></label>
          <label className="field">Cover mood
            <select value={coverTone} onChange={(e) => setCoverTone(e.target.value)}>
              <option value="sand">Warm sand</option>
              <option value="ocean">Deep ocean</option>
              <option value="foam">Seafoam</option>
            </select>
          </label>
          <label className="field">Profile picture<input type="file" accept="image/*" onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) setPictureId((await uploadPhoto(file)).id);
          }} /></label>
          <label className="field">Decorative cover<input type="file" accept="image/*" onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) setCoverId((await uploadPhoto(file)).id);
          }} /></label>
          {error ? <p className="notice error">{error}</p> : null}
          <button className="btn">Create group</button>
        </form>
      </main>
    </Shell>
  );
}
