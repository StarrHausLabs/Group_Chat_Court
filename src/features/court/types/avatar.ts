export type AvatarPart = 'skin' | 'face' | 'hair' | 'hairColor' | 'glasses' | 'outfit' | 'outfitColor' | 'accessory' | 'background';

/** Each part is an index into that part's list of original drawings or colours. */
export type AvatarParts = Record<AvatarPart, number>;
