import type { AvatarPart, AvatarParts } from '@/features/court/types/avatar';

/** How many choices each part has, and what the picker calls them. */
export const AVATAR_OPTIONS: { part: AvatarPart; label: string; names: string[]; color?: boolean }[] = [
  { part: 'skin', label: 'Skin tone', names: ['1', '2', '3', '4', '5', '6', '7', '8'], color: true },
  { part: 'face', label: 'Face', names: ['Smile', 'Grin', 'Smirk', 'Shocked', 'Unimpressed', 'Wink'] },
  { part: 'hair', label: 'Hair', names: ['None', 'Short', 'Side part', 'Curly', 'Long', 'Bun', 'Spiky', 'Big curls'] },
  { part: 'hairColor', label: 'Hair colour', names: ['Black', 'Brown', 'Chestnut', 'Blond', 'Platinum', 'Silver', 'Red', 'Violet'], color: true },
  { part: 'glasses', label: 'Glasses', names: ['None', 'Round', 'Square', 'Shades', 'Monocle'] },
  { part: 'outfit', label: 'Outfit', names: ['Robe', 'Hoodie', 'Tee', 'Blazer', 'Turtleneck'] },
  { part: 'outfitColor', label: 'Outfit colour', names: ['Violet', 'Gold', 'Black', 'Rose', 'Teal', 'Blue', 'Cream', 'Brown'], color: true },
  { part: 'accessory', label: 'Extras', names: ['None', 'Earrings', 'Freckles', 'Headphones', 'Flower', 'Blush'] },
  { part: 'background', label: 'Background', names: ['Violet', 'Gold', 'Night', 'Pine', 'Wine', 'Navy', 'Lilac', 'Sun'], color: true },
];

const COUNT = Object.fromEntries(AVATAR_OPTIONS.map((o) => [o.part, o.names.length])) as Record<AvatarPart, number>;

export const DEFAULT_AVATAR: AvatarParts = { skin: 2, face: 0, hair: 1, hairColor: 1, glasses: 0, outfit: 0, outfitColor: 0, accessory: 0, background: 0 };

/** Keeps a stored index inside the list it points into. */
export const pick = (parts: AvatarParts, part: AvatarPart) => (((parts[part] ?? 0) % COUNT[part]) + COUNT[part]) % COUNT[part];

export function randomAvatar(): AvatarParts {
  const out = { ...DEFAULT_AVATAR };
  for (const o of AVATAR_OPTIONS) out[o.part] = Math.floor(Math.random() * o.names.length);
  return out;
}

export function asAvatar(value: unknown): AvatarParts | null {
  if (!value || typeof value !== 'object') return null;
  const out = { ...DEFAULT_AVATAR };
  for (const o of AVATAR_OPTIONS) {
    const n = (value as Record<string, unknown>)[o.part];
    if (typeof n !== 'number') return null;
    out[o.part] = n;
  }
  return out;
}
