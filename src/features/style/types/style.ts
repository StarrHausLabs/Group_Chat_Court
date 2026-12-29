export type AppTheme = 'classic' | 'drama' | 'midnight' | 'soft';
export type CardLook = 'classic' | 'tabloid' | 'news' | 'movie';

export type StyleProductID = 'theme_drama' | 'theme_midnight' | 'theme_soft' | 'cards_tabloid' | 'cards_news' | 'cards_movie';

export interface StyleItem<T extends string> {
  id: T;
  name: string;
  blurb: string;
  /** null for the free item. Also the RevenueCat entitlement id. */
  productID: StyleProductID | null;
  /** Shown only until the store reports the real price. */
  listPrice: string;
}

export interface StyleState {
  theme: AppTheme;
  cardLook: CardLook;
  /** A theme being tried for free. Never saved, so a relaunch always ends it. */
  preview: AppTheme | null;
  /** The last ownership RevenueCat reported, so a paid look still shows offline. */
  owned: StyleProductID[];
  setTheme: (theme: AppTheme) => void;
  setCardLook: (look: CardLook) => void;
  setPreview: (theme: AppTheme | null) => void;
  setOwned: (owned: StyleProductID[]) => void;
}
