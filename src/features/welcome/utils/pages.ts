import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

import { JURIES } from '@/features/court/utils/juries';

type Icon = ComponentProps<typeof Ionicons>['name'];

export interface Point {
  icon: Icon;
  title: string;
  body: string;
}

export interface Page {
  key: string;
  title: string;
  intro: string;
  sections: { title?: string; points: Point[]; note?: string }[];
}

/** Where a step has a button in the app, its icon matches, so each step also shows where to look. */
export const PAGES: Page[] = [
  {
    key: 'vote',
    title: 'You’re the jury',
    intro: 'Petty arguments. You decide who’s guilty.',
    sections: [
      {
        title: 'How to vote',
        points: [
          { icon: 'home-outline', title: 'Open a case on Home', body: 'Start with the Case of the Day.' },
          { icon: 'hand-left-outline', title: 'Hear one side and vote', body: 'Tap who’s guilty. You can also pick both guilty or a misunderstanding.' },
          { icon: 'swap-horizontal-outline', title: 'Hear the other side', body: 'Keep your vote or flip it. Some cases show both sides at once.' },
          { icon: 'help-circle-outline', title: 'Something’s missing?', body: 'Ask both sides for more info before you vote.' },
          { icon: 'triangle-outline', title: 'Mountain or molehill?', body: 'If someone’s guilty, say if it’s a big deal or not. Then you see how everyone voted.' },
        ],
        note: 'When voting closes, the AI judge writes a silly sentence. The judge never picks who’s guilty.',
      },
    ],
  },
  {
    key: 'file',
    title: 'File your own case',
    intro: 'Got a petty dispute? Take it to court.',
    sections: [
      {
        title: 'How to file',
        points: [
          { icon: 'add-circle-outline', title: 'Tap the gold plus button', body: 'Tell your side, and give the other person a silly name.' },
          { icon: 'chatbubbles-outline', title: 'Get their side', body: 'Send them a private link. They have 48 hours to answer, no app needed. Or file with just your side.' },
          { icon: 'folder-outline', title: 'Check My cases', body: 'Your cases and the ones you voted on, with every verdict. Got a friend’s case code? Type it in there.' },
        ],
      },
      {
        title: 'Pick who can see it and vote',
        points: JURIES.map((j) => ({ icon: j.icon, title: j.label, body: j.note })),
      },
    ],
  },
  {
    key: 'fair',
    title: 'Fair and private',
    intro: 'Keep it petty. Nothing serious, private or intimate.',
    sections: [
      {
        points: [
          { icon: 'eye-off-outline', title: 'No real names', body: 'Everyone goes by a username. File as Anonymous and other people won’t see even that. The app’s owner still can, if a case is reported.' },
          { icon: 'checkmark-done-outline', title: 'One person, one vote', body: 'Confirm your email to vote. Votes are final, and the count stays hidden until you’ve voted. The court never adds fake votes.' },
          { icon: 'flag-outline', title: 'See something mean?', body: 'Open the case to report it or block the person.' },
          { icon: 'trophy-outline', title: 'Climb the Ranks', body: 'Earn points for voting, explaining your vote and showing up. A new race starts every Monday.' },
        ],
        note: 'You can read this again in Profile, under How it works.',
      },
    ],
  },
];
