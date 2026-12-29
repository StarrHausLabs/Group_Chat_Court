import type { AppTheme, CardLook, StyleItem, StyleProductID } from '@/features/style/types/style';

export const THEMES: StyleItem<AppTheme>[] = [
  { id: 'classic', name: 'Night Court', blurb: 'Black and gold. Always free.', productID: null, listPrice: 'Free' },
  { id: 'drama', name: 'Courtroom Drama', blurb: 'Black and deep red, for the big objections.', productID: 'theme_drama', listPrice: '$1.99' },
  { id: 'midnight', name: 'Midnight', blurb: 'Navy and silver, calm after the verdict.', productID: 'theme_midnight', listPrice: '$1.99' },
  { id: 'soft', name: 'Soft Launch', blurb: 'Cream and rose, gentle on the eyes.', productID: 'theme_soft', listPrice: '$1.99' },
];

export const CARD_LOOKS: StyleItem<CardLook>[] = [
  { id: 'classic', name: 'Classic', blurb: 'The court’s own card. Always free.', productID: null, listPrice: 'Free' },
  { id: 'tabloid', name: 'Tabloid', blurb: 'Loud headlines and a shock sticker.', productID: 'cards_tabloid', listPrice: '$0.99' },
  { id: 'news', name: 'Breaking News', blurb: 'A live news bulletin with a ticker.', productID: 'cards_news', listPrice: '$0.99' },
  { id: 'movie', name: 'Old Movie', blurb: 'A vintage picture-show poster.', productID: 'cards_movie', listPrice: '$0.99' },
];

export const STYLE_PRODUCT_IDS: StyleProductID[] = [...THEMES, ...CARD_LOOKS].flatMap((i) => (i.productID ? [i.productID] : []));

/** Each app theme's Uniwind theme name. Night Court is the original dark set. */
export const UNIWIND_THEME = { classic: 'dark', drama: 'drama', midnight: 'midnight', soft: 'soft' } as const;

/** Card looks are Uniwind themes too, applied only inside the card. Classic is always the original black and gold. */
export const CARD_THEME = { classic: 'dark', tabloid: 'tabloid', news: 'news', movie: 'movie' } as const;

export const isOwned = (item: StyleItem<string>, owned: StyleProductID[]) => item.productID === null || owned.includes(item.productID);
