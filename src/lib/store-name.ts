import { Platform } from 'react-native';

const android = Platform.OS === 'android';

/** Apple rejects an iPhone app that mentions Google Play, so each phone only names its own store. */
export const STORE_NAME = android ? 'Google Play' : 'the App Store';
export const STORE_OWNER = android ? 'Google' : 'Apple';
export const CANCEL_PATH = android
  ? 'in Google Play > your profile > Payments & subscriptions > Subscriptions'
  : 'in Settings > your name > Subscriptions';
