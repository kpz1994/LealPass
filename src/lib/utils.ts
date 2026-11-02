import { randomBytes } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 48);
}

/** Código corto tipo WL-4KD9P2 para validar en caja */
export function generateCode(): string {
  const raw = Array.from(randomBytes(5))
    .map((byte) => ALPHABET[byte % ALPHABET.length])
    .join("");
  return `WL-${raw}`;
}

export function generateToken(): string {
  return randomBytes(18).toString("base64url");
}

export function normalizeCode(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part.charAt(0).toUpperCase()).join("") || "WL";
}

export function progress(stamps: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.min(100, Math.round((stamps % goal) / goal * 100));
}
