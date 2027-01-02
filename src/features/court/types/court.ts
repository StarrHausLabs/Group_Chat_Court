export type Choice = 'side_a' | 'side_b' | 'both' | 'no_one';

/** What the jury decided. `hung` is a tie or fewer than 3 votes. */
export type Ruling = Choice | 'hung';

export type CaseRole = 'plaintiff' | 'defendant' | 'juror';

export type Judge = 'main' | 'sassy' | 'comedian' | 'rude' | 'detective' | 'mom' | 'grandma' | 'hillbilly' | 'hr' | 'reunion' | 'king' | 'sports' | 'therapist';

/** Both stories in, one side only, still waiting on the other side, or null for older cases. */
export type Sides = 'both' | 'one' | 'waiting' | null;

export type SummonsStatus = 'pending' | 'expired' | 'declined' | 'answered';

export interface Verdict {
  sentence: string;
  /** The judge wouldn't joke about this one. */
  serious?: boolean;
  /** How big a deal the jury called it; it shaped the sentence. */
  scale?: Scale;
}

/** The jury's mountain-or-molehill call on a closed case. percent is the winning share, null with no calls. */
export interface Stamp {
  scale: Scale;
  mountain: number;
  molehill: number;
  percent: number | null;
}

export interface Exhibit {
  by: string;
  text: string;
  at: string;
}

export type HotSort = 'juicy' | 'trending' | 'voted' | 'new';

export interface HotCase {
  id: string;
  title: string;
  category: string;
  excerpt: string;
  closesAt: string;
  sides: Sides;
  byCourt: boolean;
  /** Null until this person has voted. */
  total: number | null;
  stamp: Scale | null;
  /** A side added something in the last two days. */
  newEvidence?: boolean;
}

export interface CourtCase {
  id: string;
  /** Only the filer has it: they hand out the jury seats. */
  code: string | null;
  invited: boolean;
  title: string;
  category: string;
  story: string;
  sideA: string;
  sideB: string;
  defense: string | null;
  canAnswer: boolean;
  evidence: Exhibit[];
  rebuttalA: string | null;
  rebuttalB: string | null;
  rebuttalEndsAt: string | null;
  canRebut: boolean;
  /** Missing on cases saved to the phone before this existed. */
  info?: CaseInfo;
  /** Added after the verdict by either side. Missing on cases saved before this existed. */
  aftermath?: CaseUpdate[];
  /** How many more times this side can update the case. */
  updatesLeft?: number;
  sides: Sides;
  judge: Judge;
  ruling: Ruling | null;
  verdict: Verdict | null;
  /** Closed cases only. */
  stamp: Stamp | null;
  /** This juror still owes the mountain-or-molehill call; results stay sealed until then. */
  needsScale: boolean;
  judgeDue: boolean;
  isDaily: boolean;
  /** Written by the court, not filed by a person. */
  byCourt: boolean;
  /** The filer confirmed their account. Says nothing about whether the story is true. */
  verifiedAuthor: boolean;
  /** Enough jurors called it made up: out of public view, open to friends with the code. */
  flaggedFiction: boolean;
  isPublic: boolean;
  canShare: boolean;
  /** A picture of the case may be made: public ones, or a private verdict both sides approved. */
  canShareCard: boolean;
  /** Private ruled cases only. mine and other are null for jurors. */
  cardApproval: { mine: boolean | null; other: boolean | null; both: boolean } | null;
  underReview: boolean;
  privateLock: boolean;
  closed: boolean;
  closesAt: string | null;
  role: CaseRole;
  myVote: Choice | null;
  /** Null until this person has voted or voting has closed. */
  counts: Record<Choice, number> | null;
  total: number | null;
  summons: { token: string; status: SummonsStatus; expiresAt: string } | null;
  paused: boolean;
  /** Both sides answered: jurors read one story, vote, then hear the other. */
  flip: boolean;
  firstSide: 'a' | 'b';
  myFirstVote: Choice | null;
  myScale: Scale | null;
  flipStats: FlipStats | null;
  statementsOn: boolean;
  statementsOff: boolean;
  canTurnOffStatements: boolean;
  statements: Statement[];
  jurorOfTheCase: Statement | null;
  canMakeStatement: boolean;
  createdAt: string;
}

export type Scale = 'mountain' | 'molehill';

export interface FlipStats {
  flips: number;
  flipped: number;
  percent: number;
  mountain: number;
  molehill: number;
}

export interface Statement {
  key: string;
  body: string;
  choice: Choice | null;
  flipped: boolean;
  agrees: number;
  agreed: boolean;
  mine: boolean;
  hidden: boolean;
}

export interface FlipCase {
  id: string;
  title: string;
  category: string;
  flipped: number;
  votes: number;
  closed: boolean;
}

export interface Notice {
  id: string;
  kind: string;
  caseID: string | null;
  status: string;
  reason: string;
  appeal: 'open' | 'granted' | 'denied' | null;
  canAppeal: boolean;
}

export interface Notices {
  account: { error: string; message: string } | null;
  accountAppeal: 'open' | 'granted' | 'denied' | null;
  aiConsent: boolean;
  aiProvider: string;
  notices: Notice[];
  appealTo: string;
}

/** Something new on a case that Home should point out. */
export type News = 'answered' | 'declined' | 'private' | 'expired' | 'ruled' | 'made_up' | 'needs_info' | 'tell_us';

export type Need = 'start' | 'proof' | 'often' | 'agreed';

export interface AddedDetail {
  side: 'a' | 'b';
  text: string;
  at: string;
}

/** What happened next, or evidence that turned up after the verdict. */
export type UpdateKind = 'aftermath' | 'late';

export interface CaseUpdate extends AddedDetail {
  kind: UpdateKind;
}

/** Jurors saying something is missing, and what the two sides added since. */
export interface CaseInfo {
  canAsk: boolean;
  asked: boolean;
  /** Only the two sides see what was asked for. */
  needs: Record<Need, number> | null;
  details: AddedDetail[];
  canAdd: boolean;
  left: number;
}

export interface DocketEntry {
  id: string;
  title: string;
  category: string;
  defendantName: string;
  role: CaseRole;
  ruling: Ruling | null;
  sides: Sides;
  summons: SummonsStatus | null;
  summonsEndsAt: string | null;
  news: News | null;
  total: number | null;
  stamp: Scale | null;
  isPublic: boolean;
  closesAt: string | null;
  createdAt: string;
}

export interface RecordEntry {
  id: string;
  title: string;
  choice: Choice;
  share: number;
  total: number;
  ruling: Ruling | null;
  sideA: string;
  sideB: string;
}

export type Rank = 'Rookie Juror' | 'Juror' | 'Foreperson' | 'Legend';

export interface Standing {
  /** Jury Score: points for voting, explaining and turning up. Never for agreeing with the majority. */
  score: number;
  rank: Rank;
}

export interface CourtRecord extends Standing {
  votes: number;
  /** How often they voted with the majority, in percent. A fun fact, worth nothing. */
  match: number | null;
  filed: number;
  split: Record<Choice, number>;
  nickname: string | null;
  mostControversial: { id: string; title: string; share: number } | null;
  history: RecordEntry[];
}

export interface RankedJuror extends Standing {
  nickname: string;
  avatar: Record<string, number> | null;
  votes: number;
  days: number;
  explanations: number;
  isMe: boolean;
}

export interface NewCaseInput {
  title: string;
  story: string;
  evidence: string;
  category: string;
  /** A made-up name for the other side. The filer goes by their username. */
  sideB: string;
  twoSided: boolean;
  /** The Flip: jurors hear one side at a time. */
  flip: boolean;
  isPublic: boolean;
  /** Show "Anonymous" in place of the username. */
  anonymous: boolean;
  /** Jurors may leave one short comment each. */
  comments: boolean;
  votingHours: number | null;
  judge: Judge;
}

export interface ModerationCase {
  id: string;
  title: string;
  story: string;
  defense: string | null;
  hidden: boolean;
  reports: number;
  requests: string[];
}
