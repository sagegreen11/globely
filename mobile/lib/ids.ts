import { INVITE_ALPHABET } from "@globe/shared";

export function newId(): string {
  return crypto.randomUUID();
}

export function inviteCode(): string {
  let code = "";
  for (let i = 0; i < 8; i += 1) {
    code += INVITE_ALPHABET[Math.floor(Math.random() * INVITE_ALPHABET.length)];
  }
  return code;
}

export function starterScrapObjects() {
  return [
    { id: "tape-a", kind: "tape", x: 36, y: 28, w: 168, h: 30, rotation: -10, z: 2 },
    {
      id: "note-a",
      kind: "note",
      x: 48,
      y: 64,
      w: 300,
      h: 120,
      rotation: -3,
      z: 4,
      text: "start with one day you want to remember",
      bg: "#d5e6ef",
      font: "hand",
      fontSize: 28,
      color: "#1e3a4c",
    },
    {
      id: "caption-a",
      kind: "caption",
      x: 48,
      y: 220,
      w: 340,
      h: 80,
      rotation: -2,
      z: 6,
      text: "the trip starts here",
      font: "hand",
      fontSize: 32,
      color: "#493528",
      align: "center",
      bg: "rgba(255,253,247,0.92)",
    },
    { id: "shell-a", kind: "sticker", stickerId: "shell", x: 430, y: 210, w: 140, h: 140, rotation: 12, z: 8 },
    { id: "pass-a", kind: "sticker", stickerId: "pass", x: 248, y: 360, w: 200, h: 128, rotation: -5, z: 13 },
  ];
}
