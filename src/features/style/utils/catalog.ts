import type { AppTheme, CardLook, CourtHours, StyleItem, StyleProductID } from '@/features/style/types/style';

export const THEMES: StyleItem<AppTheme>[] = [
  { id: 'classic', name: 'Night Session', blurb: 'Black and gold after dark, cream and gold by day. Always free.', productID: null, listPrice: 'Free' },
  { id: 'drama', name: 'Courtroom Drama', blurb: 'Black and deep red, for the big objections.', productID: 'theme_drama', listPrice: '$1.99' },
  { id: 'midnight', name: 'Midnight', blurb: 'Navy and silver, calm after the verdict.', productID: 'theme_midnight', listPrice: '$1.99' },
  { id: 'soft', name: 'Soft Launch', blurb: 'Cream and rose, gentle on the eyes.', productID: 'theme_soft', listPrice: '$1.99' },
];

/** The Style Shop shows the free look as its own card. */
export const PAID_THEMES = THEMES.flatMap((t) => (t.id === 'classic' ? [] : [{ ...t, id: t.id }]));

export const CARD_LOOKS: StyleItem<CardLook>[] = [
  { id: 'classic', name: 'Classic', blurb: 'The court’s own card. Always free.', productID: null, listPrice: 'Free' },
  { id: 'tabloid', name: 'Tabloid', blurb: 'Loud headlines and a shock sticker.', productID: 'cards_tabloid', listPrice: '$0.99' },
  { id: 'news', name: 'Breaking News', blurb: 'A live news bulletin with a ticker.', productID: 'cards_news', listPrice: '$0.99' },
  { id: 'movie', name: 'Old Movie', blurb: 'A vintage picture-show poster.', productID: 'cards_movie', listPrice: '$0.99' },
];

export const STYLE_PRODUCT_IDS: StyleProductID[] = [...THEMES, ...CARD_LOOKS].flatMap((i) => (i.productID ? [i.productID] : []));

const SESSION = { auto: 'system', day: 'light', night: 'dark' } as const;

/** The Uniwind theme to paint. The free look is Day Session (light) or Night Session (dark). */
export const uniwindTheme = (theme: AppTheme, hours: CourtHours) => (theme === 'classic' ? SESSION[hours] : theme);

/** Card looks are Uniwind themes too, applied only inside the card. Classic is always the original black and gold. */
export const CARD_THEME = { classic: 'dark', tabloid: 'tabloid', news: 'news', movie: 'movie' } as const;

export const isOwned = (item: StyleItem<string>, owned: StyleProductID[]) => item.productID === null || owned.includes(item.productID);
