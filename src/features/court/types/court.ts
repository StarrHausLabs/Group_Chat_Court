export type Choice = 'guilty' | 'not_guilty' | 'both' | 'evidence';

export type Ruling = 'guilty' | 'not_guilty' | 'both' | 'dismissed';

export type CaseRole = 'plaintiff' | 'defendant' | 'juror';

export interface Verdict {
  ruling: Ruling;
  headline: string;
  reasoning: string;
  sentence: string;
  ruledAt: string;
  appeal: number;
}

export interface Exhibit {
  by: string;
  text: string;
  at: string;
}

export type HotSort = 'trending' | 'voted' | 'new';

export interface HotCase {
  id: string;
  title: string;
  category: string;
  excerpt: string;
  closesAt: string;
  total: number;
  /** Votes in the last 24 hours. */
  recent: number;
}

export interface CourtCase {
  id: string;
  /** Null for strangers who came from the public feed. */
  code: string | null;
  invited: boolean;
  title: string;
  category: string;
  story: string;
  plaintiff: string;
  defendantName: string;
  defense: string | null;
  evidence: Exhibit[];
  verdict: Verdict | null;
  appeals: number;
  appealsLeft: number;
  isDaily: boolean;
  isPublic: boolean;
  closesAt: string | null;
  role: CaseRole;
  myVote: Choice | null;
  counts: Record<Choice, number>;
  total: number;
  createdAt: string;
}

export interface DocketEntry {
  id: string;
  title: string;
  category: string;
  defendantName: string;
  role: CaseRole;
  ruling: Ruling | null;
  total: number;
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
}

export interface CourtRecord {
  votes: number;
  filed: number;
  split: Record<Choice, number>;
  majorityRate: number | null;
  mostControversial: { id: string; title: string; share: number } | null;
  history: RecordEntry[];
}

export interface NewCaseInput {
  title: string;
  story: string;
  category: string;
  defendantName: string;
  anonymous: boolean;
  isPublic: boolean;
  votingHours: number | null;
  authorName: string;
}
