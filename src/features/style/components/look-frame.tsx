import type { ReactNode, Ref } from 'react';
import { View } from 'react-native';
import { ScopedTheme } from 'uniwind';

import { Text } from '@/components/text';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { CARD_FOOTER } from '@/features/court/utils/links';
import type { CardLook } from '@/features/style/types/style';
import { FitBox } from '@/features/style/components/fit-box';
import { CARD_THEME } from '@/features/style/utils/catalog';

export const CARD_WIDTH = 360;
export const CARD_HEIGHT = 640;

interface LookFrameProps {
  look: CardLook;
  frameRef?: Ref<View>;
  testID?: string;
  /** The small caption under the masthead ("THE TWIST"). */
  label?: string;
  children: ReactNode;
}

/**
 * The 9:16 frame every shared picture is drawn in, in the chosen card look. Each look is
 * original art made from type and shapes only: no real outlet, show or studio.
 */
export function LookFrame({ look, frameRef, testID, label, children }: LookFrameProps) {
  return (
    <ScopedTheme theme={CARD_THEME[look]}>
      <View ref={frameRef} collapsable={false} testID={testID} className="overflow-hidden bg-background" style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}>
        {look === 'tabloid' ? <Tabloid label={label}>{children}</Tabloid> : null}
        {look === 'news' ? <News label={label}>{children}</News> : null}
        {look === 'movie' ? <Movie label={label}>{children}</Movie> : null}
        {look === 'comic' ? <Comic label={label}>{children}</Comic> : null}
        {look === 'receipt' ? <Receipt label={label}>{children}</Receipt> : null}
        {look === 'arcade' ? <Arcade label={label}>{children}</Arcade> : null}
        {look === 'casefile' ? <CaseFile label={label}>{children}</CaseFile> : null}
        {look === 'classic' ? <Classic label={label}>{children}</Classic> : null}
      </View>
    </ScopedTheme>
  );
}

interface PartProps {
  label?: string;
  children: ReactNode;
}

function Classic({ label, children }: PartProps) {
  return (
    <View className="flex-1 gap-4 p-8">
      <View className="items-center gap-2">
        <SerifText className="text-2xl text-gold">MOUNTAIN V. MOLEHILL</SerifText>
        {label ? <MonoText className="text-sm tracking-widest text-muted">{label}</MonoText> : null}
      </View>
      <FitBox>{children}</FitBox>
      <View className="items-center gap-1 border-t border-border pt-3">
        <SerifText className="text-lg text-gold">MOUNTAIN V. MOLEHILL</SerifText>
        <Text className="text-xs font-semibold text-muted">{CARD_FOOTER} · Just for fun</Text>
      </View>
    </View>
  );
}

function Tabloid({ label, children }: PartProps) {
  return (
    <View className="flex-1">
      <View className="items-center gap-1 bg-accent py-3 pl-4 pr-20">
        <Text className="font-black text-4xl uppercase leading-10 text-accent-foreground" numberOfLines={1} adjustsFontSizeToFit>
          THE MOLEHILL MOUTH
        </Text>
        <View className="flex-row items-center gap-2">
          <Text className="text-xs font-bold uppercase tracking-widest text-accent-foreground">Late edition</Text>
          <Text className="text-xs font-bold text-accent-foreground">★</Text>
          <Text className="text-xs font-bold uppercase tracking-widest text-accent-foreground">Pure drama</Text>
        </View>
      </View>
      <View className="h-2 bg-foreground" />
      <View className="flex-1 justify-between gap-3 px-5 py-4">
        {label ? (
          <View className="self-start bg-foreground px-3 py-1">
            <Text className="text-sm font-black uppercase tracking-widest text-background">{label}</Text>
          </View>
        ) : null}
        <FitBox>{children}</FitBox>
        <View className="items-center gap-1 border-t-4 border-foreground pt-3">
          <Text className="font-black text-lg uppercase text-foreground">Read all about it in the app</Text>
          <Text className="text-xs font-semibold text-foreground">{CARD_FOOTER} · Just for fun</Text>
        </View>
      </View>
      <View className="absolute right-2 top-2 size-16 items-center justify-center" pointerEvents="none">
        <View className="absolute size-12 rotate-12 bg-foreground" />
        <View className="absolute size-12 -rotate-30 bg-foreground" />
        <Text className="font-black text-sm uppercase leading-4 text-background">SHOCK!</Text>
      </View>
    </View>
  );
}

function News({ label, children }: PartProps) {
  return (
    <View className="flex-1">
      <View className="flex-row items-center justify-between bg-surface px-4 py-3">
        <View className="flex-row items-center gap-2">
          <View className="bg-danger px-2 py-1">
            <Text className="font-black text-sm uppercase tracking-widest text-danger-foreground">Breaking</Text>
          </View>
          <Text className="font-black text-lg text-foreground">MVM 24</Text>
        </View>
        <View className="flex-row items-center gap-1 rounded-full border border-foreground px-2 py-1">
          <View className="size-2 rounded-full bg-danger" />
          <Text className="text-xs font-bold uppercase text-foreground">Live</Text>
        </View>
      </View>
      <View className="h-1 bg-accent" />
      <View className="flex-1 justify-between gap-4 p-6">
        {label ? <MonoText className="text-sm uppercase tracking-widest text-accent">{label}</MonoText> : null}
        <FitBox>{children}</FitBox>
        <View className="gap-0">
          <View className="self-start bg-danger px-3 py-1">
            <Text className="text-xs font-black uppercase tracking-widest text-danger-foreground">Developing story</Text>
          </View>
          <View className="bg-accent px-3 py-2">
            <Text className="text-sm font-bold uppercase text-accent-foreground" numberOfLines={1}>
              The jury is in · Molehill news network · Stay tuned
            </Text>
          </View>
          <View className="flex-row justify-between bg-surface px-3 py-2">
            <Text className="text-xs font-semibold text-foreground">{CARD_FOOTER}</Text>
            <Text className="text-xs font-semibold text-muted">Just for fun</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function Movie({ label, children }: PartProps) {
  return (
    <View className="flex-1 p-3">
      <View className="flex-1 border-4 border-foreground p-1">
        <View className="flex-1 justify-between gap-3 border border-foreground p-4">
          <View className="items-center gap-1">
            <MonoText className="text-xs uppercase tracking-widest text-muted">A Molehill picture</MonoText>
            <SerifText className="text-2xl text-gold">MOUNTAIN V. MOLEHILL</SerifText>
            <View className="flex-row items-center gap-2">
              <View className="h-px w-10 bg-foreground" />
              <Text className="text-xs font-bold uppercase tracking-widest text-foreground">{label ?? 'Now showing'}</Text>
              <View className="h-px w-10 bg-foreground" />
            </View>
          </View>
          <FitBox>{children}</FitBox>
          <View className="items-center gap-1 border-t border-foreground pt-3">
            <SerifText className="text-base text-foreground" numberOfLines={1} adjustsFontSizeToFit>
              Coming soon to a group chat near you
            </SerifText>
            <Text className="text-xs font-semibold text-muted">{CARD_FOOTER} · Just for fun</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const DOT_ROWS = range(9);
const DOT_COLUMNS = range(22);

function Comic({ label, children }: PartProps) {
  return (
    <View className="flex-1 p-4">
      <View className="absolute inset-x-0 top-0 gap-2 pt-2" pointerEvents="none">
        {DOT_ROWS.map((row) => (
          <View key={row} className="flex-row justify-between px-1">
            {DOT_COLUMNS.map((dot) => (
              <View key={dot} className="rounded-full bg-surface" style={{ width: 10 - row, height: 10 - row }} />
            ))}
          </View>
        ))}
      </View>
      <View className="z-10 -mb-3 -rotate-2 self-start border-4 border-foreground bg-accent px-3 py-1">
        <SerifText className="text-3xl text-accent-foreground">MOUNTAIN V. MOLEHILL</SerifText>
      </View>
      <View className="flex-1 border-4 border-foreground bg-surface px-4 pb-4 pt-6">
        <FitBox>{children}</FitBox>
      </View>
      <View className="-mt-3 flex-row items-end justify-between">
        <View className="border-4 border-foreground bg-accent px-3 py-1">
          <Text className="font-black text-sm uppercase text-accent-foreground">{label ?? 'To be continued…'}</Text>
        </View>
        <View className="size-20 items-center justify-center" pointerEvents="none">
          <View className="absolute size-14 rotate-12 border-2 border-foreground bg-danger" />
          <View className="absolute size-14 -rotate-30 border-2 border-foreground bg-danger" />
          <View className="absolute size-12 rotate-12 bg-danger" />
          <SerifText className="text-2xl text-danger-foreground">POW!</SerifText>
        </View>
      </View>
      <Text className="pt-2 text-center text-xs font-semibold text-foreground">{CARD_FOOTER} · Just for fun</Text>
    </View>
  );
}

const TEETH = range(20);
/** Bar widths, in order. Decoration only: it doesn't scan as anything. */
const BARS = [3, 1, 2, 4, 1, 3, 1, 1, 4, 2, 1, 3, 2, 1, 4, 1, 2, 3, 1, 1, 2, 4, 1, 3, 1, 2, 1, 4, 2, 1, 3, 1];

function Dashes() {
  return <View className="border-t-2 border-dashed border-foreground" />;
}

function Receipt({ label, children }: PartProps) {
  return (
    <View className="flex-1 px-5 pb-7 pt-5">
      <View className="flex-1 gap-3 bg-surface px-5 pb-4 pt-5">
        <View className="items-center gap-1">
          <SerifText className="text-3xl text-foreground">MOUNTAIN V. MOLEHILL</SerifText>
          <MonoText className="text-xs uppercase tracking-widest text-muted">{label ?? 'Keep for your records'}</MonoText>
        </View>
        <Dashes />
        <FitBox>{children}</FitBox>
        <Dashes />
        <View className="flex-row justify-between">
          <Text className="text-sm font-bold uppercase text-foreground">1 × petty argument</Text>
          <Text className="text-sm font-bold uppercase text-foreground">Priceless</Text>
        </View>
        <View className="h-8 flex-row justify-center gap-1" pointerEvents="none">
          {BARS.map((width, i) => (
            <View key={i} className="h-full bg-foreground" style={{ width: width * 1.5 }} />
          ))}
        </View>
        <Text className="text-center text-xs font-semibold text-muted">{CARD_FOOTER} · Just for fun</Text>
      </View>
      <View className="h-2 flex-row overflow-hidden" pointerEvents="none">
        {TEETH.map((i) => (
          <View key={i} className="size-4 rotate-45 bg-surface" style={{ marginTop: -8 }} />
        ))}
      </View>
    </View>
  );
}

function Arcade({ label, children }: PartProps) {
  return (
    <View className="flex-1 gap-3 p-4">
      <View className="flex-row justify-between">
        <View>
          <Text className="font-black text-xs uppercase tracking-widest text-danger">Player 1</Text>
          <Text className="font-black text-sm tracking-widest text-foreground">000100</Text>
        </View>
        <View className="items-end">
          <Text className="font-black text-xs uppercase tracking-widest text-danger">Most petty</Text>
          <Text className="font-black text-sm tracking-widest text-foreground">999999</Text>
        </View>
      </View>
      <View className="flex-1 rounded-3xl border-4 border-accent p-1">
        <View className="flex-1 gap-3 rounded-2xl border-2 border-violet bg-surface p-4">
          <View className="items-center gap-1">
            <SerifText className="text-3xl text-accent">MOUNTAIN V. MOLEHILL</SerifText>
            <Text className="font-black text-xs uppercase tracking-widest text-violet">{label ?? 'Round one'}</Text>
          </View>
          <FitBox>{children}</FitBox>
        </View>
      </View>
      <View className="items-center gap-1">
        <Text className="font-black text-base uppercase tracking-widest text-accent">Insert opinion to play</Text>
        <Text className="text-xs font-semibold text-muted">{CARD_FOOTER} · Just for fun</Text>
      </View>
    </View>
  );
}

function CaseFile({ label, children }: PartProps) {
  return (
    <View className="flex-1 bg-border px-3 pb-3 pt-4">
      <View className="self-start rounded-t-xl bg-background px-4 pb-1 pt-2">
        <MonoText className="text-xs uppercase tracking-widest text-foreground">{label ?? 'Case file'}</MonoText>
      </View>
      <View className="flex-1 rounded-b-xl rounded-tr-xl bg-background p-4">
        <View className="flex-1 gap-3 bg-surface px-5 pb-4 pt-5">
          <View className="flex-row items-center justify-between gap-3 border-b-2 border-foreground pb-2">
            <SerifText className="flex-1 text-xl text-foreground" numberOfLines={1} adjustsFontSizeToFit>
              MOUNTAIN V. MOLEHILL
            </SerifText>
            <View className="-rotate-6 border-2 border-danger px-2">
              <SerifText className="text-xl text-danger">PETTY</SerifText>
            </View>
          </View>
          <FitBox>{children}</FitBox>
          <View className="items-center gap-1 border-t border-border pt-3">
            <Text className="text-sm font-bold uppercase tracking-widest text-foreground">Top secret-ish</Text>
            <Text className="text-xs font-semibold text-muted">{CARD_FOOTER} · Just for fun</Text>
          </View>
        </View>
      </View>
    </View>
  );
}
