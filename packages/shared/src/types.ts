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

export type Profile = {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  photo_id: string | null;
  preferences: Preferences;
  onboarded: boolean;
};

export type MemberRole = "creator" | "member";

export type ScrapKind =
  | "sticker"
  | "photo"
  | "caption"
  | "note"
  | "tape"
  | "shape"
  | "clipping"
  | "headline"
  | "ad"
  | "snippet"
  | "article"
  | "fragment"
  | "label"
  | "ticket";

export type ScrapObject = {
  id: string;
  kind: ScrapKind;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  z: number;
  stickerId?: string;
  photoId?: string;
  frame?: "polaroid" | "plain" | "postcard" | "stamp";
  text?: string;
  font?: string;
  fontSize?: number;
  color?: string;
  align?: "left" | "center" | "right";
  bold?: boolean;
  italic?: boolean;
  bg?: string;
};

export const SCRAP_BACKGROUNDS = [
  ["cream", "Plain cream", "bg-cream"],
  ["lined", "Lined notebook", "bg-lined"],
  ["graph", "Graph paper", "bg-graph"],
  ["dots", "Dotted paper", "bg-dots"],
  ["torn", "Torn paper", "bg-torn"],
  ["postcard", "Vintage postcard", "bg-postcard"],
  ["sand", "Sandy beige", "bg-sand"],
  ["pale", "Pale ocean", "bg-pale"],
  ["sky", "Sky blue", "bg-sky"],
  ["deep", "Deep ocean", "bg-deep"],
  ["foam", "Seafoam", "bg-foam"],
] as const;

export type MapPin = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  note?: string;
  photo_id?: string | null;
  color?: string;
  icon?: string;
  route_order?: number | null;
};

export type PhotoRecord = {
  id: string;
  owner_id: string;
  group_id: string | null;
  storage_path: string;
  mime: string;
  created_at: string;
};
