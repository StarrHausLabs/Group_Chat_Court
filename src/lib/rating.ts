import * as StoreReview from 'expo-store-review';

import { storage } from '@/lib/storage';

const VOTES_KEY = 'rating.finished-votes';
const ASK_AT = 1;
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
