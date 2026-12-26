"use client";

import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { api, photoUrl, uploadPhoto } from "@/lib/client";

type Profile = {
  display_name: string;
  username: string;
  bio: string;
  photo_id: string | null;
  preferences: Record<string, unknown>;
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<{ profile: Profile; groups: { id: string; name: string }[] }>("/api/me").then((data) => {
      setProfile(data.profile);
      setGroups(data.groups);
    });
  }, []);

  if (!profile) return <Shell><main className="page">Loading profile…</main></Shell>;

  async function save() {
    const data = await api<{ profile: Profile }>("/api/me", {
      method: "PATCH",
      body: JSON.stringify({
        displayName: profile!.display_name,
        username: profile!.username,
        bio: profile!.bio,
      }),
    });
    setProfile(data.profile);
    setMessage("Profile saved.");
  }

  return (
    <Shell>
      <main className="page stack">
        <p className="kicker">your page</p>
        <h1>{profile.display_name}</h1>
        <section className="card padded stack">
          {photoUrl(profile.photo_id) ? <img className="avatar" style={{ width: 88, height: 88 }} src={photoUrl(profile.photo_id)!} alt="" /> : <div className="avatar" style={{ width: 88, height: 88 }}>{profile.display_name.slice(0, 1)}</div>}
          <label className="btn secondary">
            Upload photo
            <input hidden type="file" accept="image/*" onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const uploaded = await uploadPhoto(file);
              const data = await api<{ profile: Profile }>("/api/me", { method: "PATCH", body: JSON.stringify({ photoId: uploaded.id }) });
              setProfile(data.profile);
            }} />
          </label>
          <label className="field">Display name<input value={profile.display_name} onChange={(e) => setProfile({ ...profile, display_name: e.target.value })} /></label>
          <label className="field">Username<input value={profile.username} onChange={(e) => setProfile({ ...profile, username: e.target.value })} /></label>
          <label className="field">Bio<textarea value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} /></label>
          <button className="btn" onClick={save}>Save profile</button>
          {message ? <p className="notice">{message}</p> : null}
        </section>
        <section className="card padded">
          <h2>Travel preferences</h2>
          <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{JSON.stringify(profile.preferences, null, 2)}</pre>
          <a className="btn secondary" href="/onboarding">Revisit the quiz</a>
        </section>
        <section className="card padded">
          <h2>Groups and previous trips</h2>
          {groups.length === 0 ? <p className="muted">No groups yet.</p> : groups.map((group) => <p key={group.id}><a href={`/g/${group.id}`}>{group.name}</a></p>)}
        </section>
      </main>
    </Shell>
  );
}
