export type PushKind = 'verdict' | 'answered' | 'expiring' | 'aftermath';

export type PushPrefs = Record<PushKind, boolean>;

export interface NotificationState {
  hasPermission: boolean;
  /** Refused in the phone's prompt, so only the phone's Settings can turn it on. */
  permissionDenied: boolean;
  loading: boolean;
  isWeb: boolean;
  requestPermission: () => Promise<boolean>;
  /** Offers notifications once, after a vote or a filed case. Does nothing after the first time. */
  offerOnce: () => void;
  sendTag: (key: string, value: string) => void;
  deleteTag: (key: string) => void;
}
