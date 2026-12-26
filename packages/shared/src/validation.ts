import { money, type Split } from "./money.ts";

export const USERNAME_PATTERN = /^[a-z0-9_]{3,24}$/;
export const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const PHOTO_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
export const PHOTO_MAX_BYTES = 1_800_000;

export function isUsername(value: string): boolean {
  return USERNAME_PATTERN.test(value);
}

export function isGroupName(value: string): boolean {
  return value.trim().length >= 2;
}

export function isInviteCode(value: string): boolean {
  const code = value.trim().toUpperCase();
  return code.length === 8 && [...code].every((char) => INVITE_ALPHABET.includes(char));
}

export function isPhotoMime(value: string): boolean {
  return (PHOTO_MIME_TYPES as readonly string[]).includes(value);
}

export function isPhotoSize(bytes: number): boolean {
  return Number.isFinite(bytes) && bytes > 0 && bytes <= PHOTO_MAX_BYTES;
}

export function pollHasEnoughPlaces(destinationIds: string[]): boolean {
  return destinationIds.filter(Boolean).length >= 2;
}

export function customSplitsMatch(amount: number, splits: Split[]): boolean {
  const sum = money(splits.reduce((total, split) => total + split.amount, 0));
  return Math.abs(sum - money(amount)) <= 0.02;
}
