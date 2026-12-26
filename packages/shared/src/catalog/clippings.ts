export type ClippingKind = "clipping" | "headline" | "ad" | "snippet" | "article" | "fragment" | "label" | "ticket";

export type Clipping = {
  id: string;
  kind: ClippingKind;
  title: string;
  body: string;
  kicker?: string;
};

export const CLIPPINGS: Clipping[] = [
  { id: "clip-harbor", kind: "clipping", kicker: "Evening edition", title: "Harbor lights stay on", body: "Ferries kept the late crossing, and the quay smelled of salt and citrus." },
  { id: "head-coast", kind: "headline", title: "Coast road opens at dawn", body: "Local paper" },
  { id: "ad-ferry", kind: "ad", kicker: "Book today", title: "Island ferry", body: "Morning boats. Window seats. Tea on deck." },
  { id: "snip-amalfi", kind: "snippet", kicker: "Amalfi Coast", title: "Lemon groves", body: "Cliff towns, slow ferries, and lunch above the sea." },
  { id: "art-kyoto", kind: "article", kicker: "Travel notes", title: "A quiet lane in Kyoto", body: "Temple bells, tea, and a market that opens before the heat." },
  { id: "frag-lisbon", kind: "fragment", kicker: "Wish you were here", title: "Lisbon", body: "Tram bells over the river." },
  { id: "label-day", kind: "label", title: "Day two", body: "keep this page" },
  { id: "ticket-ferry", kind: "ticket", kicker: "Admit one", title: "Ferry stub", body: "Gate 4 · 16:40" },
];
