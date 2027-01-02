export type AppTheme = 'classic' | 'drama' | 'midnight' | 'soft' | 'evergreen' | 'grape' | 'beach';
/** Which free look is on: auto follows the phone's own light or dark setting. */
export type CourtHours = 'auto' | 'day' | 'night';
export type CardLook = 'classic' | 'tabloid' | 'news' | 'movie' | 'comic' | 'receipt' | 'arcade' | 'casefile';

export type StyleProductID = 'theme_drama' | 'theme_midnight' | 'theme_soft' | 'theme_evergreen' | 'theme_grape' | 'theme_beach' | 'cards_tabloid' | 'cards_news' | 'cards_movie' | 'cards_comic' | 'cards_receipt' | 'cards_arcade' | 'cards_casefile';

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
  courtHours: CourtHours;
  cardLook: CardLook;
  /** A theme being tried for free. Never saved, so a relaunch always ends it. */
  preview: AppTheme | null;
  /** When the preview runs out, in milliseconds. */
  previewEnds: number | null;
  /** The theme whose time just ran out, until they buy it or say no thanks. */
  previewOver: AppTheme | null;
  /** The day each theme was last tried, so it's once a day. */
  tried: Partial<Record<AppTheme, string>>;
  /** The last ownership RevenueCat reported, so a paid look still shows offline. */
  owned: StyleProductID[];
  /** Bought All Access: every judge, theme and card style. */
  allAccess: boolean;
  setTheme: (theme: AppTheme) => void;
  setCourtHours: (hours: CourtHours) => void;
  setCardLook: (look: CardLook) => void;
  /** Starts a free try, unless this theme already had one today. */
  startPreview: (theme: AppTheme) => void;
  /** `timeUp` keeps the offer to buy on screen. */
  endPreview: (timeUp?: boolean) => void;
  setOwned: (owned: StyleProductID[], allAccess: boolean) => void;
}
