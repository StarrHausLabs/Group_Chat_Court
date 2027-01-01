import { DEFAULT_AVATAR } from '@/features/court/utils/avatar';
import type { AvatarParts } from '@/features/court/types/avatar';
import type { CourtCase, FlipCase, HotCase, Statement } from '@/features/court/types/court';
import type { Rewards, Week, WeekJuror } from '@/features/rewards/types/rewards';

const HOUR = 3_600_000;
const inHours = (h: number) => new Date(Date.now() + h * HOUR).toISOString();

const avatar = (parts: Partial<AvatarParts>): AvatarParts => ({ ...DEFAULT_AVATAR, ...parts });

const base = (): CourtCase => ({
  id: 'scene',
  code: null,
  invited: false,
  title: '',
  category: 'Roommates',
  story: '',
  sideA: '',
  sideB: '',
  defense: null,
  canAnswer: false,
  evidence: [],
  rebuttalA: null,
  rebuttalB: null,
  rebuttalEndsAt: null,
  canRebut: false,
  sides: 'both',
  judge: 'main',
  ruling: null,
  verdict: null,
  stamp: null,
  needsScale: false,
  judgeDue: false,
  isDaily: false,
  byCourt: false,
  verifiedAuthor: true,
  flaggedFiction: false,
  isPublic: true,
  canShare: true,
  canShareCard: true,
  cardApproval: null,
  underReview: false,
  privateLock: false,
  closed: false,
  closesAt: inHours(19),
  role: 'juror',
  myVote: null,
  counts: null,
  total: null,
  summons: null,
  paused: false,
  flip: false,
  firstSide: 'a',
  myFirstVote: null,
  myScale: null,
  flipStats: null,
  statementsOn: true,
  statementsOff: false,
  canTurnOffStatements: false,
  statements: [],
  jurorOfTheCase: null,
  canMakeStatement: false,
  createdAt: inHours(-5),
});

const statement = (key: string, body: string, agrees: number): Statement => ({
  key,
  body,
  choice: 'side_b',
  flipped: false,
  agrees,
  agreed: false,
  mine: false,
  hidden: false,
});

export const sceneCases = (): Record<string, CourtCase> => ({
  'scene-daily': {
    ...base(),
    id: 'scene-daily',
    isDaily: true,
    byCourt: true,
    verifiedAuthor: false,
    title: 'Who owes who for the labeled leftovers?',
    story: 'My name was on the lid. In marker. Twice. It was gone by noon.',
    sideA: 'LabelMaker',
    sideB: 'FridgeRaider',
    defense: 'It sat there for five days. I called that a rescue.',
  },
  'scene-flip': {
    ...base(),
    id: 'scene-flip',
    category: 'Friends',
    flip: true,
    title: 'Is 40 minutes late still “on my way”?',
    story: 'I held our table for 40 minutes. Every text said “on my way.” Then I heard the shower running on the phone.',
    sideA: 'TableForTwo',
    sideB: 'AlmostThere',
    defense: 'I was on my way. Emotionally.',
  },
  'scene-verdict': {
    ...base(),
    id: 'scene-verdict',
    title: 'Who ate the last slice of birthday cake?',
    story: 'I saved the last slice for later and it vanished overnight.',
    sideA: 'CakeKeeper',
    sideB: 'MidnightFork',
    defense: 'There was no name on it. There was barely a slice.',
    ruling: 'side_b',
    verdict: { sentence: 'MidnightFork bakes a whole new cake and writes “sorry” on it in icing.', scale: 'mountain' },
    stamp: { scale: 'mountain', mountain: 29, molehill: 13, percent: 69 },
    closed: true,
    closesAt: inHours(-2),
    myVote: 'side_b',
    myScale: 'mountain',
    counts: { side_a: 6, side_b: 31, both: 4, no_one: 1 },
    total: 42,
    statements: [statement('a', 'Birthday cake has an owner. It’s the birthday.', 12), statement('b', 'You don’t eat the last slice without asking.', 8)],
    jurorOfTheCase: statement('a', 'Birthday cake has an owner. It’s the birthday.', 12),
  },
});

const hotCase = (id: string, title: string, category: string, excerpt: string, hours: number): HotCase => ({
  id,
  title,
  category,
  excerpt,
  closesAt: inHours(hours),
  sides: 'both',
  byCourt: false,
  total: null,
  stamp: null,
});

export const sceneHot = (): HotCase[] => [
  hotCase('scene-hot-1', 'Is 40 minutes late still “on my way”?', 'Friends', 'I held our table for 40 minutes.', 9),
  hotCase('scene-hot-2', 'Who gets the aux cord on a road trip?', 'Friends', 'Driver picks the music. That’s the law.', 21),
  hotCase('scene-hot-3', 'Is the dog allowed on the good couch?', 'Pets', 'We agreed: no dogs. Then I found the blanket.', 30),
];

export const sceneFlips = (): FlipCase[] => [
  { id: 'scene-flip-1', title: 'Does splitting the bill mean evenly?', category: 'Food', flipped: 41, votes: 56, closed: true },
];

const juror = (place: number, nickname: string, score: number, votes: number, parts: Partial<AvatarParts>, isMe = false): WeekJuror => ({
  place,
  nickname,
  avatar: avatar(parts),
  score,
  votes,
  days: Math.max(2, 8 - place),
  explanations: Math.max(1, 9 - place),
  isMe,
});

export const sceneWeek = (): Week => ({
  endsAt: inHours(52),
  minVotes: 5,
  jurors: [
    juror(1, 'CouchCounsel', 214, 38, { skin: 5, hair: 3, hairColor: 0, glasses: 1, outfit: 1, background: 3 }),
    juror(2, 'PettyOfficer', 189, 33, { skin: 1, hair: 5, hairColor: 4, outfit: 2, outfitColor: 3, background: 5 }),
    juror(3, 'WaffleDocket', 176, 30, { skin: 3, hair: 2, hairColor: 2, glasses: 2, outfitColor: 5, background: 1 }, true),
    juror(4, 'ObjectionOlive', 151, 27, { skin: 6, hair: 6, hairColor: 1, outfit: 3, background: 6 }),
    juror(5, 'SnackWitness', 128, 22, { skin: 0, hair: 4, hairColor: 5, outfitColor: 6, background: 2 }),
    juror(6, 'GavelGoblin', 97, 17, { skin: 4, hair: 7, hairColor: 3, glasses: 3, background: 4 }),
  ],
  me: { ...juror(3, 'WaffleDocket', 176, 30, { skin: 3, hair: 2, hairColor: 2, glasses: 2, outfitColor: 5, background: 1 }, true), behind: 14 },
  lastWinners: [],
});

export const sceneRewards = (): Rewards => ({ streak: 4, votedToday: false, streakGoal: 7, badges: [], passUntil: null, adPassesLeft: 0 });

export const SCENE_AVATAR = avatar({ skin: 3, hair: 2, hairColor: 2, glasses: 2, outfitColor: 5, background: 1 });
