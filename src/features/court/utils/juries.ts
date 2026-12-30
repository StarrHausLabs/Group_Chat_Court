/** Who can see a case and vote on it. The same words on the welcome screen and the filing form. */
export const JURIES = [
  {
    value: 'private',
    label: 'Friends only',
    icon: 'lock-closed-outline',
    note: 'Only people with your case code or link can see it and vote. It never shows up in the public lists.',
  },
  {
    value: 'public',
    label: 'Friends and the public',
    icon: 'earth-outline',
    note: 'Your friends can vote, and so can anyone in the app. Anyone can find it and share it. You can make it private later.',
  },
] as const;
