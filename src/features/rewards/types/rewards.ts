export interface Badge {
  id: string;
  name: string;
  how: string;
  progress: number;
  goal: number;
  earned: boolean;
}

export interface Rewards {
  streak: number;
  votedToday: boolean;
  /** Every this many days in a row pays out a Court Pass. */
  streakGoal: number;
  badges: Badge[];
  passUntil: string | null;
  adPassesLeft: number;
}

export interface WeekJuror {
  place: number;
  nickname: string;
  avatar: Record<string, number> | null;
  score: number;
  votes: number;
  days: number;
  explanations: number;
  isMe: boolean;
}

export interface Week {
  endsAt: string;
  /** Votes it takes to win the week. */
  minVotes: number;
  jurors: WeekJuror[];
  /** `behind`: points it takes to pass the person above. */
  me: (WeekJuror & { behind: number }) | null;
  lastWinners: WeekJuror[];
}
