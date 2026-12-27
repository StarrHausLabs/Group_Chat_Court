import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { CountUp } from '@/features/court/components/count-up';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { VerdictStamp } from '@/features/court/components/verdict-stamp';
import type { CourtCase, Ruling } from '@/features/court/types/court';
import { DISCLAIMER, findingLine, judgeName, share } from '@/features/court/utils/verdicts';

interface VerdictCardProps {
  courtCase: CourtCase;
  ruling: Ruling;
  animate: boolean;
}

export function VerdictCard({ courtCase: c, ruling, animate }: VerdictCardProps) {
  const verdict = c.verdict;
  const pct = ruling !== 'hung' && c.counts && c.total ? share(c.counts, c.total, ruling) : null;
  return (
    <Card>
      <View className="items-center gap-4 py-2" testID="verdict-card">
        <MonoText className="text-xs tracking-widest text-muted">THE JURY HAS DECIDED</MonoText>
        <VerdictStamp ruling={ruling} animate={animate} />
        <SerifText className="text-center text-xl font-semibold leading-7 text-foreground">{findingLine(ruling, c)}</SerifText>
        {pct === null ? null : (
          <View className="flex-row items-baseline gap-2">
            <CountUp value={pct} run={animate} suffix="%" className="text-3xl font-bold text-foreground" />
            <Text className="text-sm font-semibold uppercase text-muted">of the jury agreed</Text>
          </View>
        )}
      </View>
      {verdict ? (
        <>
          <View className="h-px bg-border" />
          {verdict.headline ? <SerifText className="text-xl font-semibold leading-7 text-foreground">{verdict.headline}</SerifText> : null}
          {verdict.reasoning ? <Text className="text-base leading-6 text-foreground">{verdict.reasoning}</Text> : null}
          {verdict.firstSentence ? (
            <View className="gap-1">
              <MonoText className="text-xs tracking-widest text-muted">
                FIRST SENTENCE · {verdict.review === 'too_soft' ? 'TOO SOFT' : 'TOO HARSH'}
              </MonoText>
              <SerifText className="text-base italic leading-6 text-muted line-through">{verdict.firstSentence}</SerifText>
            </View>
          ) : null}
          <View className="gap-1">
            <MonoText className="text-xs tracking-widest text-muted">
              {verdict.final ? 'FINAL SENTENCE' : ruling === 'no_one' ? 'PEACE ORDER' : 'SENTENCE'} · {judgeName(c.judge).toUpperCase()}
            </MonoText>
            <SerifText className="text-lg italic leading-7 text-foreground" testID="sentence">
              {verdict.sentence}
            </SerifText>
          </View>
        </>
      ) : null}
      <Text className="text-xs text-muted">{DISCLAIMER}</Text>
    </Card>
  );
}
