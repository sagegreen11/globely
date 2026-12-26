import { requireIdentity } from "../../cursor/identity";
import { sql } from "./db";

export type Profile = {
  sub: string;
  stage: string;
  username: string;
  display_name: string;
  bio: string;
  photo_id: string | null;
  preferences: Preferences;
  onboarded: boolean;
};

export type Preferences = {
  vacationTypes?: string[];
  environments?: string[];
  activities?: string[];
  pace?: string;
  accommodation?: string;
  budget?: string;
  destinations?: string;
  travelScope?: string;
};

export type Viewer = {
  sub: string;
  stage: string;
  name: string;
  profile: Profile;
};

function slugName(name: string, sub: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 16);
  const tail = sub.replace(/[^a-z0-9]/gi, "").slice(-4) || "trip";
  return `${base || "traveler"}${tail}`.slice(0, 24);
}

export async function requireViewer(request: Request): Promise<Viewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person") {
    return Response.json({ error: "This action is for signed-in people." }, { status: 403 });
  }
  const stage = identity.stage;
  const existing = await sql<Profile>(
    "select sub, stage, username, display_name, bio, photo_id, preferences, onboarded from profiles where sub = $1 and stage = $2",
    [identity.sub, stage],
  );
  if (existing[0]) {
    return { sub: identity.sub, stage, name: identity.name, profile: existing[0] };
  }
  let username = slugName(identity.name, identity.sub);
  for (let i = 0; i < 8; i += 1) {
    const clash = await sql("select 1 from profiles where stage = $1 and username = $2", [stage, username]);
    if (clash.length === 0) break;
    username = `${slugName(identity.name, identity.sub)}${i + 2}`;
  }
  const display = identity.name.trim() || "Traveler";
  await sql(
    `insert into profiles (sub, stage, username, display_name)
     values ($1, $2, $3, $4)
     on conflict (sub, stage) do nothing`,
    [identity.sub, stage, username, display],
  );
  const created = await sql<Profile>(
    "select sub, stage, username, display_name, bio, photo_id, preferences, onboarded from profiles where sub = $1 and stage = $2",
    [identity.sub, stage],
  );
  return { sub: identity.sub, stage, name: identity.name, profile: created[0] };
}

export async function memberRole(groupId: string, sub: string, stage: string): Promise<string | null> {
  const rows = await sql<{ role: string }>(
    `select m.role from group_members m
     join groups g on g.id = m.group_id
     where m.group_id = $1 and m.sub = $2 and g.stage = $3`,
    [groupId, sub, stage],
  );
  return rows[0]?.role ?? null;
}

export function newId(): string {
  return crypto.randomUUID();
}

export function inviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i += 1) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return code;
}

export async function notify(stage: string, sub: string, groupId: string | null, kind: string, body: string) {
  await sql(
    "insert into notifications (id, stage, sub, group_id, kind, body) values ($1, $2, $3, $4, $5, $6)",
    [newId(), stage, sub, groupId, kind, body],
  );
}

export async function notifyGroup(stage: string, groupId: string, except: string, kind: string, body: string) {
  const members = await sql<{ sub: string }>("select sub from group_members where group_id = $1", [groupId]);
  for (const member of members) {
    if (member.sub !== except) await notify(stage, member.sub, groupId, kind, body);
  }
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "private, no-store" } });
}
