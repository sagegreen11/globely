export type Sticker = { id: string; label: string; group: string; svg: string };

function mark(body: string, fill = "#245A78"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${body.replaceAll("CURRENT", fill)}</svg>`;
}

export const STICKERS: Sticker[] = [
  { id: "shell", label: "Seashell", group: "Coastal", svg: mark(`<path fill="#E8D6B5" stroke="CURRENT" stroke-width="2" d="M32 8c14 8 22 20 20 34-8 10-32 10-40 0C10 28 18 16 32 8z"/><path fill="none" stroke="CURRENT" d="M32 12v34M22 18c4 10 4 20 2 28M42 18c-4 10-4 20-2 28"/>`) },
  { id: "star", label: "Starfish", group: "Coastal", svg: mark(`<path fill="#D9C29B" stroke="CURRENT" stroke-width="2" d="M32 6l6 16 17 1-13 11 5 16-15-9-15 9 5-16L9 23l17-1z"/>`) },
  { id: "wave", label: "Waves", group: "Coastal", svg: mark(`<path fill="none" stroke="#4C91B8" stroke-width="3" d="M6 28c6-8 10-8 16 0s10 8 16 0 10-8 16 0"/><path fill="none" stroke="#245A78" stroke-width="3" d="M6 40c6-8 10-8 16 0s10 8 16 0 10-8 16 0"/>`) },
  { id: "sun", label: "Sun", group: "Coastal", svg: mark(`<circle cx="32" cy="32" r="10" fill="#E8D6B5" stroke="CURRENT" stroke-width="2"/><g stroke="CURRENT" stroke-width="2"><path d="M32 6v8M32 50v8M6 32h8M50 32h8M12 12l6 6M46 46l6 6M52 12l-6 6M18 46l-6 6"/></g>`) },
  { id: "cloud", label: "Clouds", group: "Coastal", svg: mark(`<path fill="#E7F1F4" stroke="CURRENT" stroke-width="2" d="M18 40h28a10 10 0 0 0 0-20 12 12 0 0 0-22-4A9 9 0 0 0 18 40z"/>`) },
  { id: "palm", label: "Palm", group: "Coastal", svg: mark(`<path fill="none" stroke="#245A78" stroke-width="3" d="M32 56c0-16 2-24 2-30"/><path fill="#4C91B8" d="M34 24c-10-2-16-10-16-10 8 2 14 4 16 8 2-8 10-12 16-12 0 0-6 10-16 14zM34 26c8 0 16 4 18 10-8-2-14-4-18-8-2 6-10 10-16 10 4-6 10-10 16-12z"/>`) },
  { id: "dollar", label: "Sand dollar", group: "Coastal", svg: mark(`<circle cx="32" cy="32" r="18" fill="#FFFDF7" stroke="CURRENT" stroke-width="2"/><path fill="none" stroke="CURRENT" d="M32 16v32M20 24l24 16M20 40l24-16"/>`) },
  { id: "umbrella", label: "Umbrella", group: "Coastal", svg: mark(`<path fill="#4C91B8" d="M8 32a24 16 0 0 1 48 0H8z"/><path fill="none" stroke="CURRENT" stroke-width="2" d="M32 32v20M28 52h8"/>`) },
  { id: "glasses", label: "Sunglasses", group: "Coastal", svg: mark(`<rect x="6" y="24" width="22" height="14" rx="4" fill="#245A78"/><rect x="36" y="24" width="22" height="14" rx="4" fill="#245A78"/><path stroke="CURRENT" stroke-width="2" d="M28 30h8"/>`) },
  { id: "plane", label: "Airplane", group: "Travel", svg: mark(`<path fill="#4C91B8" stroke="CURRENT" stroke-width="1.5" d="M8 34l20-4 8-16 4 2-4 14 16 2 2 4-18 2-6 12-4-1 3-12-21 3z"/>`) },
  { id: "case", label: "Suitcase", group: "Travel", svg: mark(`<rect x="12" y="20" width="40" height="28" rx="4" fill="#D9C29B" stroke="CURRENT" stroke-width="2"/><path fill="none" stroke="CURRENT" stroke-width="2" d="M24 20v-6h16v6M12 32h40"/>`) },
  { id: "pass", label: "Boarding pass", group: "Travel", svg: mark(`<rect x="6" y="18" width="52" height="28" rx="3" fill="#FFFDF7" stroke="CURRENT" stroke-width="2"/><path stroke="#4C91B8" stroke-dasharray="3 2" d="M40 18v28"/><path stroke="CURRENT" d="M12 28h20M12 36h14"/>`) },
  { id: "stamp", label: "Passport stamp", group: "Travel", svg: mark(`<circle cx="32" cy="32" r="18" fill="none" stroke="#245A78" stroke-width="3"/><circle cx="32" cy="32" r="12" fill="none" stroke="#4C91B8" stroke-width="2"/><path stroke="CURRENT" d="M22 32h20"/>`) },
  { id: "postcard", label: "Postcard", group: "Travel", svg: mark(`<rect x="8" y="16" width="48" height="32" fill="#FFFDF7" stroke="CURRENT" stroke-width="2"/><rect x="12" y="20" width="22" height="16" fill="#A9D5E8"/><path stroke="CURRENT" d="M38 24h12M38 30h10M38 36h12"/>`) },
  { id: "map", label: "Map", group: "Travel", svg: mark(`<path fill="#C7E3E8" stroke="CURRENT" stroke-width="2" d="M10 16l14-4 16 6 14-4v34l-14 4-16-6-14 4z"/><path fill="none" stroke="#245A78" d="M24 12v34M40 18v34"/>`) },
  { id: "tag", label: "Luggage tag", group: "Travel", svg: mark(`<path fill="#E8D6B5" stroke="CURRENT" stroke-width="2" d="M18 14h22l10 12-18 24H18z"/><circle cx="28" cy="24" r="3" fill="#245A78"/>`) },
  { id: "ticket", label: "Ticket", group: "Travel", svg: mark(`<path fill="#FFFDF7" stroke="CURRENT" stroke-width="2" d="M8 22h48v8a4 4 0 0 0 0 8v8H8v-8a4 4 0 0 0 0-8z"/>`) },
  { id: "spark", label: "Star", group: "Decorative", svg: mark(`<path fill="#4C91B8" d="M32 8l4 14h14l-11 8 4 14-11-8-11 8 4-14-11-8h14z"/>`) },
  { id: "heart", label: "Heart", group: "Decorative", svg: mark(`<path fill="#4C91B8" d="M32 52S10 38 10 24a10 10 0 0 1 18-6 10 10 0 0 1 18 6c0 14-22 28-14 28z"/>`) },
  { id: "flower", label: "Flower", group: "Decorative", svg: mark(`<circle cx="32" cy="32" r="6" fill="#E8D6B5"/><g fill="#A9D5E8" stroke="CURRENT"><circle cx="32" cy="18" r="7"/><circle cx="32" cy="46" r="7"/><circle cx="18" cy="32" r="7"/><circle cx="46" cy="32" r="7"/></g>`) },
  { id: "arrow", label: "Arrow", group: "Decorative", svg: mark(`<path fill="none" stroke="CURRENT" stroke-width="3" d="M10 40c12-18 24-18 40-8"/><path fill="CURRENT" d="M46 24l10 8-12 4z"/>`) },
  { id: "note", label: "Handwritten note", group: "Decorative", svg: mark(`<rect x="12" y="10" width="40" height="44" fill="#FFFDF7" stroke="CURRENT"/><path stroke="#4C91B8" d="M18 22h28M18 30h22M18 38h26"/>`) },
  { id: "doodle", label: "Doodle", group: "Decorative", svg: mark(`<path fill="none" stroke="#245A78" stroke-width="2" d="M12 40c8-20 16 8 24-8s12 4 16-6"/>`) },
  { id: "tape", label: "Tape", group: "Decorative", svg: mark(`<rect x="8" y="24" width="48" height="16" fill="#C7E3E8" opacity="0.9" transform="rotate(-8 32 32)"/>`) },
  { id: "clip", label: "Paper clip", group: "Decorative", svg: mark(`<path fill="none" stroke="#245A78" stroke-width="3" d="M24 14h12a8 8 0 0 1 0 16H22a10 10 0 0 0 0 20h18"/>`) },
  { id: "frame", label: "Frame", group: "Decorative", svg: mark(`<rect x="10" y="10" width="44" height="44" fill="none" stroke="#493528" stroke-width="4"/><rect x="16" y="16" width="32" height="32" fill="none" stroke="#D9C29B" stroke-width="2"/>`) },
  { id: "food", label: "Food", group: "Food", svg: mark(`<ellipse cx="32" cy="36" rx="18" ry="10" fill="#E8D6B5" stroke="CURRENT"/><path fill="#4C91B8" d="M20 30c4-10 20-10 24 0"/>`) },
  { id: "coffee", label: "Coffee", group: "Food", svg: mark(`<path fill="#FFFDF7" stroke="CURRENT" stroke-width="2" d="M16 22h26v18a10 10 0 0 1-10 10H26a10 10 0 0 1-10-10z"/><path fill="none" stroke="CURRENT" stroke-width="2" d="M42 28h6a6 6 0 0 1 0 12h-6"/>`) },
  { id: "cream", label: "Ice cream", group: "Food", svg: mark(`<path fill="#A9D5E8" d="M22 28a10 10 0 0 1 20 0z"/><path fill="#D9C29B" d="M24 28l8 26 8-26z"/>`) },
  { id: "camera", label: "Camera", group: "Food", svg: mark(`<rect x="10" y="20" width="44" height="28" rx="4" fill="#245A78"/><circle cx="32" cy="34" r="8" fill="#E7F1F4"/><rect x="18" y="16" width="10" height="6" fill="#4C91B8"/>`) },
  { id: "museum", label: "Museum ticket", group: "Food", svg: mark(`<rect x="12" y="14" width="40" height="36" fill="#FFFDF7" stroke="CURRENT" stroke-width="2"/><path stroke="#4C91B8" d="M20 24h24M20 32h18M20 40h22"/>`) },
  { id: "resto", label: "Restaurant", group: "Food", svg: mark(`<path stroke="CURRENT" stroke-width="2" fill="none" d="M20 12v40M16 12v12a4 4 0 0 0 8 0V12M40 12v16h8V12M44 28v24"/>`) },
];

export function stickerById(id: string): Sticker | undefined {
  return STICKERS.find((sticker) => sticker.id === id);
}
