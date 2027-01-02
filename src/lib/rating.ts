import * as StoreReview from 'expo-store-review';
import { Linking } from 'react-native';

import { isAppStoreCopy } from '@/lib/app-store-copy';
import { explain } from '@/lib/confirm';
import { storage } from '@/lib/storage';

const VOTES_KEY = 'rating.finished-votes';
const ASK_AT = 5;
/** Lets the result land on screen first. */
const PAUSE_MS = 1500;

/**
 * Counts a finished vote and, on the fifth, asks the store for its own rating prompt. The store
 * decides whether anything shows. Never put a question of ours in front of it.
 */
export function countFinishedVote() {
  const votes = (storage.getNumber(VOTES_KEY) ?? 0) + 1;
  storage.set(VOTES_KEY, votes);
  if (votes !== ASK_AT) return;
  setTimeout(async () => {
    try {
      if (await StoreReview.isAvailableAsync()) await StoreReview.requestReview();
    } catch {
      // A rating is never worth an error on screen.
    }
  }, PAUSE_MS);
}

/** The owner's App Store listing, opened at the review form. */
const REVIEW_URL = 'https://apps.apple.com/app/id6852306105?action=write-review';

/** The Rate row in Profile. Anyone can use it, happy or not: Apple doesn't allow steering reviews. */
export async function openReviewPage() {
  if (await isAppStoreCopy()) return Linking.openURL(REVIEW_URL).catch(() => explain('That didn’t open', 'Find Mountain v. Molehill in the App Store to leave a review.'));
  explain('Thanks for wanting to', 'Reviews open once you have the App Store version of Mountain v. Molehill.');
}
