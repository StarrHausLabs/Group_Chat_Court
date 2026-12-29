import type { ReactNode, Ref } from 'react';
import { View } from 'react-native';
import { ScopedTheme } from 'uniwind';

import { Text } from '@/components/text';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { CARD_FOOTER } from '@/features/court/utils/links';
import type { CardLook } from '@/features/style/types/style';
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
    <View className="flex-1 justify-between p-8">
      <View className="items-center gap-2">
        <SerifText className="text-2xl text-gold">MOUNTAIN V. MOLEHILL</SerifText>
        {label ? <MonoText className="text-sm tracking-widest text-muted">{label}</MonoText> : null}
      </View>
      <View className="shrink justify-center gap-6 overflow-hidden">{children}</View>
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
      <View className="flex-1 justify-between gap-4 p-6">
        {label ? (
          <View className="self-start bg-foreground px-3 py-1">
            <Text className="text-sm font-black uppercase tracking-widest text-background">{label}</Text>
          </View>
        ) : null}
        <View className="shrink justify-center gap-6 overflow-hidden">{children}</View>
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
        <View className="shrink justify-center gap-6 overflow-hidden">{children}</View>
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
          <View className="shrink justify-center gap-6 overflow-hidden">{children}</View>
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
