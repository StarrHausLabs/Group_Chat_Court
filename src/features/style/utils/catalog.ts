import type { AppTheme, CardLook, CourtHours, StyleItem, StyleProductID } from '@/features/style/types/style';

export const THEMES: StyleItem<AppTheme>[] = [
  { id: 'classic', name: 'Night Session', blurb: 'Black and gold after dark, cream and gold by day. Always free.', productID: null, listPrice: 'Free' },
  { id: 'drama', name: 'Courtroom Drama', blurb: 'Deep red, for the big objections.', productID: 'theme_drama', listPrice: '$0.99' },
  { id: 'midnight', name: 'Midnight', blurb: 'Navy and silver, calm after the verdict.', productID: 'theme_midnight', listPrice: '$0.99' },
  { id: 'soft', name: 'Soft Launch', blurb: 'Rose and cream, gentle on the eyes.', productID: 'theme_soft', listPrice: '$0.99' },
  { id: 'evergreen', name: 'Evergreen', blurb: 'Forest green, for the mountain half of the name.', productID: 'theme_evergreen', listPrice: '$0.99' },
  { id: 'grape', name: 'Grape Soda', blurb: 'Purple with a little fizz of mint.', productID: 'theme_grape', listPrice: '$0.99' },
  { id: 'beach', name: 'Beach Recess', blurb: 'Sea blue and coral. Court is out for lunch.', productID: 'theme_beach', listPrice: '$0.99' },
];

/** The Style Shop shows the free look as its own card. */
export const PAID_THEMES = THEMES.flatMap((t) => (t.id === 'classic' ? [] : [{ ...t, id: t.id }]));

export const CARD_LOOKS: StyleItem<CardLook>[] = [
  { id: 'classic', name: 'Classic', blurb: 'The court’s own card. Always free.', productID: null, listPrice: 'Free' },
  { id: 'tabloid', name: 'Tabloid', blurb: 'Loud headlines and a shock sticker.', productID: 'cards_tabloid', listPrice: '$0.99' },
  { id: 'news', name: 'Breaking News', blurb: 'A live news bulletin with a ticker.', productID: 'cards_news', listPrice: '$0.99' },
  { id: 'movie', name: 'Old Movie', blurb: 'A vintage picture-show poster.', productID: 'cards_movie', listPrice: '$0.99' },
  { id: 'receipt', name: 'The Receipts', blurb: 'For when you kept the receipts.', productID: 'cards_receipt', listPrice: '$0.99' },
  { id: 'comic', name: 'Comic Book', blurb: 'Bright panels, big dots, one loud POW.', productID: 'cards_comic', listPrice: '$0.99' },
  { id: 'arcade', name: 'Arcade', blurb: 'Neon lights and a high score.', productID: 'cards_arcade', listPrice: '$0.99' },
  { id: 'casefile', name: 'Case File', blurb: 'A manila folder with a red stamp.', productID: 'cards_casefile', listPrice: '$0.99' },
];

export const STYLE_PRODUCT_IDS: StyleProductID[] = [...THEMES, ...CARD_LOOKS].flatMap((i) => (i.productID ? [i.productID] : []));

const SESSION = { auto: 'system', day: 'light', night: 'dark' } as const;

/** Every paid theme comes in a day and a night version too. */
export const THEME_LOOKS = {
  drama: { day: 'drama-day', night: 'drama' },
  midnight: { day: 'midnight-day', night: 'midnight' },
  soft: { day: 'soft', night: 'soft-night' },
  evergreen: { day: 'evergreen-day', night: 'evergreen' },
  grape: { day: 'grape-day', night: 'grape' },
  beach: { day: 'beach-day', night: 'beach' },
} as const;

/** The Uniwind theme to paint. On Auto, `phoneDark` picks between a paid theme's day and night. */
export const uniwindTheme = (theme: AppTheme, hours: CourtHours, phoneDark: boolean) =>
  theme === 'classic' ? SESSION[hours] : THEME_LOOKS[theme][hours === 'auto' ? (phoneDark ? 'night' : 'day') : hours];

/** Card looks are Uniwind themes too, applied only inside the card. Classic is always the original black and gold. */
export const CARD_THEME = { classic: 'dark', tabloid: 'tabloid', news: 'news', movie: 'movie', comic: 'comic', receipt: 'receipt', arcade: 'arcade', casefile: 'casefile' } as const;

/** What to list: a style the store doesn't sell yet stays out of sight while the others have prices. */
export const inStore = (item: StyleItem<string>, owned: StyleProductID[], price: (id: string | null) => string | null) =>
  isOwned(item, owned) || price(item.productID) !== null || STYLE_PRODUCT_IDS.every((id) => price(id) === null);

export const isOwned = (item: StyleItem<string>, owned: StyleProductID[]) => item.productID === null || owned.includes(item.productID);
