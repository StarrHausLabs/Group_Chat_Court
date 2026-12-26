import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ChoiceChips } from '@/features/court/components/choice-chips';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import type { CourtCase, Review } from '@/features/court/types/court';
import { duration } from '@/features/court/utils/deadline';
import { REVIEWS, share } from '@/features/court/utils/verdicts';

interface SentenceReviewProps {
  review: NonNullable<CourtCase['review']>;
  now: number;
  busy: boolean;
  onReview: (choice: Review) => void;
}

export function SentenceReview({ review, now, busy, onReview }: SentenceReviewProps) {
  const { counts, total } = review;
  if (!review.canReview && (!counts || !total)) return null;
  return (
    <Card>
      <SerifText className="text-lg font-semibold text-foreground">How’s the sentence?</SerifText>
      {review.canReview ? (
        <>
          <ChoiceChips options={REVIEWS} value={null as Review | null} onChange={(v) => !busy && v && onReview(v)} />
          <Text className="text-sm leading-5 text-muted">
            One rating each. If Too Soft or Too Harsh wins, the judge resentences once. {duration(review.endsAt, now)} left.
          </Text>
        </>
      ) : counts && total ? (
        <View className="gap-2">
          {REVIEWS.map((r) => (
            <View key={r.value} className="flex-row items-center justify-between">
              <Text className="text-base text-foreground">
                {r.label}
                {review.myChoice === r.value ? '  · your rating' : ''}
              </Text>
              <MonoText className="text-sm text-muted">{share(counts, total, r.value)}%</MonoText>
            </View>
          ))}
          <Text className="text-sm text-muted">{review.open ? `Ratings close in ${duration(review.endsAt, now)}.` : 'Ratings are closed.'}</Text>
        </View>
      ) : null}
    </Card>
  );
}
