export type Sticker = { id: string; label: string; group: string; svg: string };

function sticker(id: string, art: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" aria-hidden="true">
    <defs>
      <filter id="${id}-cut" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" flood-color="#493528" flood-opacity="0.28"/>
      </filter>
    </defs>
    <g filter="url(#${id}-cut)">
      ${art}
    </g>
  </svg>`;
}

export const STICKERS: Sticker[] = [
  { id: "shell", label: "Seashell", group: "Shells", svg: sticker("shell", `
    <path d="M40 18c14 8 20 20 16 34-10 8-22 8-32 0-4-14 2-26 16-34z" fill="#f3d7b0"/>
    <path d="M40 22c8 10 10 22 6 32M40 22c-8 10-10 22-6 32M28 34c8 4 16 4 24 0M26 44c9 3 19 3 28 0" fill="none" stroke="#c9846a" stroke-width="1.6"/>
    <path d="M34 54c4 3 8 3 12 0" fill="none" stroke="#e8b7a2" stroke-width="2"/>`) },
  { id: "star", label: "Starfish", group: "Stars", svg: sticker("star", `
    <path d="M40 16l6 14 15 1-11 10 4 15-14-8-14 8 4-15-11-10 15-1z" fill="#e39a62"/>
    <circle cx="40" cy="38" r="3" fill="#f6d7b4"/>
    <circle cx="34" cy="34" r="1.2" fill="#c56b45"/><circle cx="46" cy="34" r="1.2" fill="#c56b45"/>
    <circle cx="40" cy="46" r="1.2" fill="#c56b45"/>`) },
  { id: "wave", label: "Waves", group: "Doodles", svg: sticker("wave", `
    <path d="M16 46c6-10 12-10 18 0s12 10 18 0 10-8 14-2" fill="none" stroke="#4c91b8" stroke-width="4" stroke-linecap="round"/>
    <path d="M16 56c6-8 12-8 18 0s12 8 18 0 10-6 14-1" fill="none" stroke="#245a78" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="54" cy="30" r="3" fill="#a9d5e8"/>`) },
  { id: "sun", label: "Sun", group: "Doodles", svg: sticker("sun", `
    <g stroke="#e0a14a" stroke-width="2.4" stroke-linecap="round">
      <path d="M40 14v8M40 58v8M14 40h8M58 40h8M22 22l6 6M52 52l6 6M58 22l-6 6M28 52l-6 6"/>
    </g>
    <circle cx="40" cy="40" r="12" fill="#f0c36a"/>
    <circle cx="36" cy="38" r="1.4" fill="#493528"/><circle cx="44" cy="38" r="1.4" fill="#493528"/>
    <path d="M35 44c3 3 7 3 10 0" fill="none" stroke="#493528" stroke-width="1.4"/>`) },
  { id: "cloud", label: "Clouds", group: "Doodles", svg: sticker("cloud", `
    <path d="M24 48h30a10 10 0 0 0 1-20 12 12 0 0 0-22-3 9 9 0 0 0-9 23z" fill="#d7eef4"/>
    <path d="M28 46h22" stroke="#fff" stroke-width="2" opacity="0.8"/>`) },
  { id: "palm", label: "Palm", group: "Travel", svg: sticker("palm", `
    <path d="M38 62c2-16 4-24 2-32" fill="none" stroke="#8a5a32" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M40 30c-12-2-18-12-16-14 10 4 14 8 16 12 1-10 12-16 20-14-6 8-12 12-20 16z" fill="#3f8f78"/>
    <path d="M40 32c12 1 18 8 18 14-8-2-14-6-18-10-2 6-10 10-16 8 4-6 10-10 16-12z" fill="#2f6f62"/>`) },
  { id: "dollar", label: "Sand dollar", group: "Shells", svg: sticker("dollar", `
    <circle cx="40" cy="40" r="18" fill="#f7efe2" stroke="#d9c29b" stroke-width="2"/>
    <path d="M40 24v32M28 32l24 16M28 48l24-16" stroke="#c4a882" stroke-width="1.5"/>
    <circle cx="40" cy="40" r="4" fill="none" stroke="#c4a882"/>`) },
  { id: "umbrella", label: "Umbrella", group: "Travel", svg: sticker("umbrella", `
    <path d="M16 40a24 16 0 0 1 48 0z" fill="#e27d6a"/>
    <path d="M16 40a24 16 0 0 1 16-14v14z" fill="#f4efe4"/>
    <path d="M40 26v2a24 16 0 0 1 24 12h-24z" fill="#4c91b8"/>
    <path d="M40 40v20" stroke="#493528" stroke-width="2"/>
    <path d="M36 60h8" stroke="#493528" stroke-width="2"/>`) },
  { id: "glasses", label: "Sunglasses", group: "Travel", svg: sticker("glasses", `
    <rect x="14" y="34" width="22" height="14" rx="6" fill="#245a78"/>
    <rect x="44" y="34" width="22" height="14" rx="6" fill="#245a78"/>
    <path d="M36 40h8M14 38h-4M66 38h4" stroke="#493528" stroke-width="2"/>
    <path d="M18 38h8" stroke="#a9d5e8" stroke-width="2" opacity="0.7"/>`) },
  { id: "plane", label: "Airplane", group: "Airplanes", svg: sticker("plane", `
    <path d="M14 42l24-4 10-16 5 2-6 14 16 3v5l-18 2-6 14-5-1 4-13-24 2z" fill="#f4efe4" stroke="#245a78" stroke-width="1.5"/>
    <path d="M38 38l8-12" stroke="#4c91b8" stroke-width="2"/>`) },
  { id: "case", label: "Suitcase", group: "Travel", svg: sticker("case", `
    <rect x="18" y="28" width="44" height="28" rx="5" fill="#c9846a"/>
    <rect x="22" y="32" width="36" height="8" rx="2" fill="#e8b7a2"/>
    <path d="M32 28v-6h16v6" fill="none" stroke="#493528" stroke-width="2"/>
    <circle cx="40" cy="44" r="2" fill="#fffdf7"/>`) },
  { id: "pass", label: "Boarding pass", group: "Luggage tags", svg: sticker("pass", `
    <rect x="12" y="26" width="56" height="28" rx="4" fill="#fff8ea" stroke="#d9c29b"/>
    <path d="M48 26v28" stroke="#4c91b8" stroke-dasharray="3 2"/>
    <path d="M18 34h22M18 42h16" stroke="#493528" stroke-width="1.6"/>
    <text x="52" y="44" font-size="8" fill="#245a78" font-family="serif">12A</text>`) },
  { id: "stamp", label: "Passport stamp", group: "Stamps", svg: sticker("stamp", `
    <circle cx="40" cy="40" r="18" fill="none" stroke="#b5523a" stroke-width="2.4"/>
    <circle cx="40" cy="40" r="13" fill="none" stroke="#b5523a" stroke-width="1.2"/>
    <path d="M30 40h20" stroke="#b5523a" stroke-width="1.6"/>
    <text x="40" y="36" text-anchor="middle" font-size="9" fill="#b5523a" font-family="serif">ARRIVED</text>`) },
  { id: "postcard", label: "Postcard", group: "Travel", svg: sticker("postcard", `
    <rect x="14" y="24" width="52" height="34" fill="#fffdf7" stroke="#d9c29b"/>
    <rect x="18" y="28" width="22" height="16" fill="#7eb7c9"/>
    <path d="M18 40l6-6 5 4 6-7 5 9" fill="#f4efe4"/>
    <path d="M44 32h16M44 38h12M44 46h16" stroke="#c4a882" stroke-width="1.4"/>`) },
  { id: "map", label: "Map", group: "Maps", svg: sticker("map", `
    <path d="M16 24l16-4 16 6 16-4v34l-16 4-16-6-16 4z" fill="#e7f1f4" stroke="#245a78"/>
    <path d="M32 20v34M48 26v34" stroke="#4c91b8"/>
    <path d="M24 40c8 2 16-4 28 2" fill="none" stroke="#c9846a" stroke-width="1.6"/>`) },
  { id: "tag", label: "Luggage tag", group: "Luggage tags", svg: sticker("tag", `
    <path d="M24 22h24l12 12-18 26H24z" fill="#f0d7a8" stroke="#c4a882"/>
    <circle cx="34" cy="32" r="3" fill="#245a78"/>
    <path d="M30 42h16M30 48h12" stroke="#493528" stroke-width="1.4"/>`) },
  { id: "ticket", label: "Ticket", group: "Luggage tags", svg: sticker("ticket", `
    <path d="M14 30h52v8a5 5 0 0 0 0 10v8H14v-8a5 5 0 0 0 0-10z" fill="#f7efe2" stroke="#c9846a"/>
    <path d="M40 32v22" stroke="#c9846a" stroke-dasharray="2 2"/>
    <path d="M20 40h12M48 40h12" stroke="#245a78" stroke-width="1.5"/>`) },
  { id: "spark", label: "Star", group: "Stars", svg: sticker("spark", `
    <path d="M40 16l5 14h15l-12 9 5 15-13-9-13 9 5-15-12-9h15z" fill="#e0b15a"/>
    <path d="M40 24l2 8h8" fill="none" stroke="#fff4d8" stroke-width="1.4"/>`) },
  { id: "heart", label: "Heart", group: "Flowers", svg: sticker("heart", `
    <path d="M40 58S18 44 18 32a10 10 0 0 1 18-6 10 10 0 0 1 18 6c0 12-22 26-14 26z" fill="#d36b6b"/>
    <path d="M28 32c2-4 6-4 8 0" fill="none" stroke="#f6d0d0" stroke-width="2"/>`) },
  { id: "flower", label: "Flower", group: "Flowers", svg: sticker("flower", `
    <circle cx="40" cy="28" r="8" fill="#f2c1c8"/><circle cx="52" cy="38" r="8" fill="#f2c1c8"/>
    <circle cx="46" cy="52" r="8" fill="#f2c1c8"/><circle cx="34" cy="52" r="8" fill="#f2c1c8"/>
    <circle cx="28" cy="38" r="8" fill="#f2c1c8"/><circle cx="40" cy="40" r="6" fill="#e0b15a"/>`) },
  { id: "arrow", label: "Arrow", group: "Doodles", svg: sticker("arrow", `
    <path d="M18 50c12-18 24-16 38-6" fill="none" stroke="#245a78" stroke-width="3" stroke-linecap="round"/>
    <path d="M50 36l12 8-14 4z" fill="#245a78"/>`) },
  { id: "note", label: "Handwritten note", group: "Doodles", svg: sticker("note", `
    <path d="M22 18h32l6 8v36H22z" fill="#fff8ea" stroke="#e0d2b8"/>
    <path d="M54 18v8h6" fill="#f0e2c8"/>
    <path d="M28 34h24M28 42h20M28 50h22" stroke="#4c91b8" stroke-width="1.5"/>`) },
  { id: "doodle", label: "Doodle", group: "Doodles", svg: sticker("doodle", `
    <path d="M18 48c8-18 14 8 24-6s12 6 20-8" fill="none" stroke="#245a78" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="58" cy="30" r="2" fill="#e0b15a"/>`) },
  { id: "tape", label: "Tape", group: "Doodles", svg: sticker("tape", `
    <path d="M14 34h52l-4 16H18z" fill="#c7e3e8" opacity="0.95"/>
    <path d="M18 38h40M20 44h36" stroke="#fff" stroke-width="1.2" opacity="0.7"/>`) },
  { id: "clip", label: "Paper clip", group: "Doodles", svg: sticker("clip", `
    <path d="M32 20h12a8 8 0 0 1 0 16H30a10 10 0 0 0 0 20h18" fill="none" stroke="#8aa0ad" stroke-width="3.2" stroke-linecap="round"/>`) },
  { id: "frame", label: "Frame", group: "Doodles", svg: sticker("frame", `
    <rect x="18" y="18" width="44" height="44" fill="#fffdf7" stroke="#c4a882" stroke-width="4"/>
    <rect x="26" y="26" width="28" height="28" fill="#d7eef4"/>`) },
  { id: "postmark", label: "Postmark", group: "Stamps", svg: sticker("postmark", `
    <circle cx="40" cy="40" r="22" fill="none" stroke="#1e3a4c" stroke-width="2.4"/>
    <circle cx="40" cy="40" r="16" fill="none" stroke="#1e3a4c" stroke-width="1.2"/>
    <path d="M28 40h24M32 34h16M32 46h16" stroke="#3d7ea6" stroke-width="1.4"/>`) },
  { id: "airmail", label: "Airmail stamp", group: "Stamps", svg: sticker("airmail", `
    <rect x="16" y="20" width="48" height="40" fill="#fffdf7" stroke="#1e3a4c" stroke-width="2"/>
    <rect x="16" y="20" width="48" height="8" fill="#c45c4a"/>
    <rect x="16" y="52" width="48" height="8" fill="#3d7ea6"/>
    <path d="M24 38l16-8 16 8-16 6z" fill="#7ea3b5"/>`) },
  { id: "fern", label: "Pressed fern", group: "Flowers", svg: sticker("fern", `
    <path d="M40 62V22" stroke="#2f6f62" stroke-width="2"/>
    <path d="M40 30c-10 2-14 8-14 8M40 38c10 2 14 8 14 8M40 46c-10 2-14 8-14 8M40 54c10 2 14 8 14 8" fill="none" stroke="#3f8f78" stroke-width="2"/>`) },
  { id: "jet", label: "Jet trail", group: "Airplanes", svg: sticker("jet", `
    <path d="M18 46c16-4 28-14 40-22" fill="none" stroke="#7ea3b5" stroke-width="2" stroke-dasharray="3 4"/>
    <path d="M46 22l18 8-16 6 8 12-12-6-8 8 2-12-12-4z" fill="#1e3a4c"/>`) },
  { id: "compass", label: "Compass rose", group: "Maps", svg: sticker("compass", `
    <circle cx="40" cy="40" r="20" fill="#fffdf7" stroke="#1e3a4c" stroke-width="2"/>
    <path d="M40 22l6 18-6 18-6-18z" fill="#c45c4a"/>
    <path d="M22 40l18-6 18 6-18 6z" fill="#3d7ea6"/>`) },
  { id: "food", label: "Food", group: "Food & activity", svg: sticker("food", `
    <ellipse cx="40" cy="46" rx="20" ry="10" fill="#f4efe4" stroke="#d9c29b"/>
    <path d="M26 42c4-12 24-12 28 0" fill="#e27d6a"/>
    <circle cx="34" cy="40" r="2" fill="#f0c36a"/><circle cx="44" cy="38" r="2" fill="#3f8f78"/>`) },
  { id: "coffee", label: "Coffee", group: "Food & activity", svg: sticker("coffee", `
    <path d="M22 30h30v16a12 12 0 0 1-12 12H34a12 12 0 0 1-12-12z" fill="#fffdf7" stroke="#c4a882" stroke-width="2"/>
    <path d="M52 36h6a6 6 0 0 1 0 12h-6" fill="none" stroke="#c4a882" stroke-width="2"/>
    <path d="M30 28c2-6 6-6 8 0M40 26c2-6 6-6 8 0" fill="none" stroke="#a9d5e8" stroke-width="1.6"/>
    <ellipse cx="37" cy="40" rx="10" ry="4" fill="#8a5a32"/>`) },
  { id: "cream", label: "Ice cream", group: "Food & activity", svg: sticker("cream", `
    <circle cx="40" cy="30" r="12" fill="#f2c1c8"/>
    <circle cx="32" cy="34" r="8" fill="#f7efe2"/>
    <path d="M30 40l10 24 10-24z" fill="#e0b15a"/>
    <path d="M34 46h12" stroke="#c9846a"/>`) },
  { id: "camera", label: "Camera", group: "Food & activity", svg: sticker("camera", `
    <rect x="16" y="28" width="48" height="28" rx="5" fill="#245a78"/>
    <circle cx="40" cy="42" r="9" fill="#d7eef4"/>
    <circle cx="40" cy="42" r="5" fill="#4c91b8"/>
    <rect x="24" y="22" width="12" height="8" rx="2" fill="#4c91b8"/>
    <circle cx="56" cy="34" r="2" fill="#e0b15a"/>`) },
  { id: "museum", label: "Museum ticket", group: "Food & activity", svg: sticker("museum", `
    <rect x="18" y="20" width="44" height="40" rx="3" fill="#fff8ea" stroke="#c4a882"/>
    <path d="M26 32h28M26 40h22M26 48h26" stroke="#4c91b8" stroke-width="1.6"/>
    <circle cx="50" cy="28" r="4" fill="#e0b15a"/>`) },
  { id: "resto", label: "Restaurant", group: "Food & activity", svg: sticker("resto", `
    <path d="M28 20v40M24 20v12a4 4 0 0 0 8 0V20" fill="none" stroke="#493528" stroke-width="2.2"/>
    <path d="M50 20v18h8V20M54 38v22" fill="none" stroke="#493528" stroke-width="2.2"/>`) },
];

export function stickerById(id: string): Sticker | undefined {
  return STICKERS.find((item) => item.id === id);
}
