import { View } from 'react-native';

import { Card } from '@/components/card';
import { Pressable } from '@/components/pressable';
import { Text } from '@/components/text';
import type { CourtCase, Review } from '@/features/court/types/court';
import { duration } from '@/features/court/utils/deadline';
import { REVIEWS, share } from '@/features/court/utils/verdicts';
import { cn } from '@/lib/cn';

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
      <Text className="text-xs font-semibold uppercase tracking-widest text-muted">Rate the sentence</Text>
      <View className="flex-row gap-2">
        {REVIEWS.map((r) => {
          const mine = review.myChoice === r.value;
          return (
            <View key={r.value} className="flex-1">
              <Pressable
                testID={`review-${r.value}`}
                accessibilityRole="button"
                accessibilityState={{ disabled: !review.canReview || busy, selected: mine }}
                isDisabled={!review.canReview || busy}
                onPress={() => onReview(r.value)}>
                <View className={cn('min-h-14 items-center justify-center gap-0.5 rounded-xl border px-2', mine ? 'border-gold bg-surface-tertiary' : 'border-border bg-surface-secondary')}>
                  <Text className="text-sm font-bold text-foreground">{r.label}</Text>
                  {counts && total ? <Text className="font-display text-lg text-gold">{`${share(counts, total, r.value)}%`}</Text> : null}
                </View>
              </Pressable>
            </View>
          );
        })}
      </View>
      <Text className="text-sm leading-5 text-muted">
        {review.canReview
          ? `One rating each. If Too Soft or Too Harsh wins, the judge resentences once. ${duration(review.endsAt, now)} left.`
          : review.open
            ? `Ratings close in ${duration(review.endsAt, now)}.`
            : 'Ratings are closed.'}
      </Text>
    </Card>
  );
}
