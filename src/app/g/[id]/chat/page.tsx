"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { DESTINATIONS } from "@/data/destinations";
import { api, photoUrl, uploadPhoto } from "@/lib/client";

type Message = {
  id: string;
  sender_sub: string;
  display_name: string;
  photo_id: string | null;
  body: string;
  kind: string;
  payload: { destinationId?: string; photoId?: string; activity?: string; pollTitle?: string };
  reply_to: string | null;
  pinned: boolean;
  edited_at: string | null;
  deleted_at: string | null;
  created_at: string;
};

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [reactions, setReactions] = useState<{ message_id: string; emoji: string; sub: string }[]>([]);
  const [typing, setTyping] = useState<{ display_name: string }[]>([]);
  const [me, setMe] = useState("");
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  async function load() {
    const data = await api<{ messages: Message[]; reactions: typeof reactions; typing: typeof typing; me: string }>(`/api/groups/${id}/messages`);
    setMessages(data.messages);
    setReactions(data.reactions);
    setTyping(data.typing);
    setMe(data.me);
  }
  useEffect(() => {
    load().catch(() => undefined);
    const timer = setInterval(() => load().catch(() => undefined), 2000);
    return () => clearInterval(timer);
  }, [id]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);

  async function send(extra?: Partial<{ kind: string; payload: unknown; body: string }>) {
    await api(`/api/groups/${id}/messages`, {
      method: "POST",
      body: JSON.stringify({ body: extra?.body ?? text, replyTo, kind: extra?.kind ?? "text", payload: extra?.payload ?? {} }),
    });
    setText("");
    setReplyTo(null);
    await load();
  }

  const pinned = messages.filter((message) => message.pinned && !message.deleted_at);

  return (
    <Shell>
      <main className="page stack">
        <GroupNav id={id} />
        <p className="kicker">postcards back and forth</p>
        <h1>Group channel</h1>
        {pinned.length ? <div className="notice">Pinned: {pinned.map((message) => message.body || message.kind).join(" · ")}</div> : null}
        <section className="chat chat-journal">
          {messages.map((message) => {
            const reply = messages.find((item) => item.id === message.reply_to);
            const destination = message.payload?.destinationId ? DESTINATIONS.find((item) => item.id === message.payload.destinationId) : null;
            return (
              <article key={message.id} className={`bubble ${message.sender_sub === me ? "mine" : ""}`}>
                <div className="row">
                  {photoUrl(message.photo_id) ? <img className="avatar" src={photoUrl(message.photo_id)!} alt="" /> : <span className="avatar">{message.display_name.slice(0, 1)}</span>}
                  <strong>{message.display_name}</strong>
                  <span className="muted">{new Date(message.created_at).toLocaleTimeString()}</span>
                </div>
                {reply ? <p className="muted">Replying to {reply.body || reply.kind}</p> : null}
                {message.deleted_at ? <p className="muted">Message deleted</p> : <p className="hand chat-hand">{message.body}{message.edited_at ? " · edited" : ""}</p>}
                {message.payload?.photoId ? <img className="photo" src={photoUrl(message.payload.photoId)!} alt="" /> : null}
                {destination ? (
                  <div className="card">
                    <img className="photo" src={destination.photo} alt="" />
                    <div className="padded">
                      <h3>{destination.name}</h3>
                      <div className="row">
                        <a href={`/discover/${destination.id}`}>View</a>
                        <button className="btn ghost" onClick={() => api("/api/saved", { method: "POST", body: JSON.stringify({ destinationId: destination.id }) })}>Save</button>
                        <button className="btn ghost" onClick={() => api(`/api/groups/${id}/polls`, { method: "POST", body: JSON.stringify({ title: `Add ${destination.name}?`, destinationIds: [destination.id, "lisbon"] }) })}>Add to a poll</button>
                      </div>
                    </div>
                  </div>
                ) : null}
                {message.kind === "activity" ? <button className="btn secondary" onClick={() => api(`/api/groups/${id}/itinerary`, { method: "POST", body: JSON.stringify({ title: message.payload.activity || message.body }) })}>Add to itinerary</button> : null}
                <div className="row">
                  {["🌊", "☀️", "🐚"].map((emoji) => (
                    <button key={emoji} className="chip" onClick={async () => { await api(`/api/groups/${id}/messages`, { method: "POST", body: JSON.stringify({ action: "react", messageId: message.id, emoji }) }); await load(); }}>
                      {emoji} {reactions.filter((reaction) => reaction.message_id === message.id && reaction.emoji === emoji).length || ""}
                    </button>
                  ))}
                  <button className="btn ghost" onClick={() => setReplyTo(message.id)}>Reply</button>
                  <button className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/messages`, { method: "POST", body: JSON.stringify({ action: "pin", messageId: message.id, pinned: !message.pinned }) }); await load(); }}>{message.pinned ? "Unpin" : "Pin"}</button>
                  {message.sender_sub === me && !message.deleted_at ? <>
                    <button className="btn ghost" onClick={async () => { const next = prompt("Edit message", message.body); if (next) { await api(`/api/groups/${id}/messages`, { method: "POST", body: JSON.stringify({ action: "edit", messageId: message.id, body: next }) }); await load(); } }}>Edit</button>
                    <button className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/messages`, { method: "POST", body: JSON.stringify({ action: "delete", messageId: message.id }) }); await load(); }}>Delete</button>
                  </> : null}
                </div>
              </article>
            );
          })}
          <div ref={end} />
        </section>
        {typing.length ? <p className="muted">{typing.map((person) => person.display_name).join(", ")} typing…</p> : null}
        {replyTo ? <p className="notice">Replying <button className="btn ghost" onClick={() => setReplyTo(null)}>Cancel</button></p> : null}
        <form className="card padded stack" onSubmit={async (event) => { event.preventDefault(); await send(); }}>
          <textarea className="hand chat-compose" value={text} onChange={(e) => { setText(e.target.value); api(`/api/groups/${id}/messages`, { method: "POST", body: JSON.stringify({ action: "typing" }) }).catch(() => undefined); }} placeholder="Write to the group" />
          <div className="row">
            <button className="btn">Send</button>
            <label className="btn secondary">Photo<input hidden type="file" accept="image/*" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; const photo = await uploadPhoto(file, id); await send({ kind: "photo", body: "Shared a photo", payload: { photoId: photo.id } }); }} /></label>
            <button type="button" className="btn secondary" onClick={() => send({ kind: "destination", body: "Shared a destination", payload: { destinationId: "amalfi" } })}>Share Amalfi</button>
            <button type="button" className="btn secondary" onClick={() => send({ kind: "activity", body: "Sunset swim", payload: { activity: "Sunset swim" } })}>Share activity</button>
            <button type="button" className="btn secondary" onClick={() => send({ kind: "poll", body: "Opened a poll from chat", payload: { pollTitle: "Where next?" } })}>Share poll note</button>
          </div>
        </form>
      </main>
    </Shell>
  );
}
