import { Button } from 'heroui-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Switch } from '@/components/switch';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { PageHeader } from '@/components/page-header';
import { BackLink } from '@/features/court/components/back-link';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import type { Judge, ModerationCase } from '@/features/court/types/court';
import { judgeName } from '@/features/court/utils/verdicts';
import { apiGet, apiPost } from '@/lib/api';
import { confirmDelete } from '@/lib/confirm';

interface HeldItem {
  id: string;
  kind: string;
  excerpt: string;
  reason: string;
  priority: string;
  author_id: string | null;
}

interface OpenAppeal {
  id: string;
  text: string;
  item_id: string | null;
}

type SettingKey = 'ads_enabled' | 'public_statements' | 'verified_only';

interface Queue {
  items: HeldItem[];
  appeals: OpenAppeal[];
  settings: Record<SettingKey, boolean>;
}

const SETTINGS: { key: SettingKey; title: string; note: string }[] = [
  { key: 'ads_enabled', title: 'Ads', note: 'The banner at the bottom, ads between cases, and watch-an-ad rewards.' },
  { key: 'public_statements', title: 'Juror comments on public cases', note: 'Private cases always have them.' },
  { key: 'verified_only', title: 'Confirmed emails only', note: 'People confirm their email before they vote, file or comment. Leave this on unless the emails stop arriving.' },
];

/** For the app's admins: on/off switches, anything held for review, appeals, reported cases and hidden judges. */
export default function ModerationScreen() {
  const [cases, setCases] = useState<ModerationCase[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [queue, setQueue] = useState<Queue | null>(null);
  const [judges, setJudges] = useState<{ judge: Judge; enabled: boolean }[]>([]);

  useEffect(() => {
    apiGet<Queue>('/moderation/queue')
      .then(setQueue)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'The queue couldn’t load.'));
    apiGet<{ judges: { judge: Judge; enabled: boolean }[] }>('/moderation/judges')
      .then((r) => setJudges(r.judges))
      .catch(() => {});
    apiGet<{ cases: ModerationCase[] }>('/moderation/cases')
      .then((r) => setCases(r.cases))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'The queue couldn’t load.'));
  }, []);

  const decide = async (id: string, action: 'restore' | 'remove') => {
    setError(null);
    try {
      await apiPost(`/moderation/cases/${id}`, { action });
      setCases((list) => list?.filter((c) => c.id !== id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t save. Try again.');
    }
  };

  const settle = async (path: string, action: string, id: string) => {
    setError(null);
    try {
      await apiPost(path, { action });
      setQueue((q) => (q ? { ...q, items: q.items.filter((i) => i.id !== id), appeals: q.appeals.filter((a) => a.id !== id) } : q));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t save. Try again.');
    }
  };

  const toggleSetting = async (key: SettingKey, enabled: boolean) => {
    setError(null);
    const put = (on: boolean) => setQueue((q) => (q ? { ...q, settings: { ...q.settings, [key]: on } } : q));
    put(enabled);
    try {
      await apiPost('/moderation/settings', { key, enabled });
    } catch (e) {
      put(!enabled);
      setError(e instanceof Error ? e.message : 'That didn’t save. Try again.');
    }
  };

  const toggleJudge = async (judge: Judge, enabled: boolean) => {
    setError(null);
    setJudges((list) => list.map((j) => (j.judge === judge ? { ...j, enabled } : j)));
    try {
      await apiPost(`/moderation/judges/${judge}`, { enabled });
    } catch (e) {
      setJudges((list) => list.map((j) => (j.judge === judge ? { ...j, enabled: !enabled } : j)));
      setError(e instanceof Error ? e.message : 'That didn’t save. Try again.');
    }
  };

  return (
    <View className="flex-1 bg-background">
      <PageHeader>
        <BackLink />
      </PageHeader>
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
      <Text className="text-3xl font-bold text-foreground">Admin</Text>
      {error ? <Text className="text-sm text-danger">{error}</Text> : null}

      {queue ? (
        <Card list>
          {SETTINGS.map((o) => (
            <View key={o.key} className="flex-row items-center justify-between gap-3 py-3">
              <View className="flex-1 gap-0.5">
                <Text className="text-base font-semibold text-foreground">{`${o.title}: ${queue.settings[o.key] ? 'on' : 'off'}`}</Text>
                <Text className="text-sm leading-5 text-muted">{o.note}</Text>
              </View>
              <Switch testID={`setting-${o.key}`} accessibilityLabel={o.title} isSelected={queue.settings[o.key]} onSelectedChange={(on) => (pressHaptic(), toggleSetting(o.key, on))} />
            </View>
          ))}
        </Card>
      ) : null}

      {queue?.items.length ? <SerifText className="text-2xl text-foreground">Waiting for you</SerifText> : null}
      {queue?.items.map((i) => (
        <Card key={i.id}>
          <MonoText className="text-xs tracking-widest text-muted">{`${i.priority} · ${i.kind.replace('_', ' ')}`.toUpperCase()}</MonoText>
          <Text className="text-base leading-6 text-foreground">{i.excerpt}</Text>
          <Text className="text-sm leading-5 text-muted">{i.reason}</Text>
          <Button testID={`approve-${i.id}`} variant="secondary" onPress={() => (pressHaptic(), settle(`/moderation/items/${i.id}`, 'approve', i.id))}>
            It’s fine, allow it
          </Button>
          <Button
            variant="danger"
            onPress={() =>
              confirmDelete({ title: 'Remove this?', message: 'It’s deleted for good.', confirmLabel: 'Remove', onConfirm: () => settle(`/moderation/items/${i.id}`, 'remove', i.id) })
            }>
            Remove it
          </Button>
          {i.author_id ? (
            <Button
              variant="ghost"
              onPress={() =>
                confirmDelete({
                  title: 'Remove this and ban them?',
                  message: 'It’s deleted and their account can’t post again unless you lift the ban.',
                  confirmLabel: 'Remove and ban',
                  onConfirm: () => settle(`/moderation/items/${i.id}`, 'ban', i.id),
                })
              }>
              Remove and ban
            </Button>
          ) : null}
        </Card>
      ))}

      {queue?.appeals.length ? <SerifText className="text-2xl text-foreground">Appeals</SerifText> : null}
      {queue?.appeals.map((a) => (
        <Card key={a.id}>
          <MonoText className="text-xs tracking-widest text-muted">{a.item_id ? 'ABOUT SOMETHING HIDDEN' : 'ABOUT AN ACCOUNT PAUSE'}</MonoText>
          <Text className="text-base leading-6 text-foreground">{a.text}</Text>
          <Button variant="secondary" onPress={() => (pressHaptic(), settle(`/moderation/appeals/${a.id}`, 'grant', a.id))}>
            Grant it
          </Button>
          <Button variant="danger" onPress={() => (pressHaptic(), settle(`/moderation/appeals/${a.id}`, 'deny', a.id))}>
            Turn it down
          </Button>
        </Card>
      ))}

      <SerifText className="text-2xl text-foreground">Reported cases</SerifText>
      {cases?.map((c) => (
        <Card key={c.id}>
          <MonoText className="text-xs tracking-widest text-muted">
            {c.hidden ? 'HIDDEN' : 'STILL VISIBLE'} · {c.reports} {c.reports === 1 ? 'REPORT' : 'REPORTS'}
          </MonoText>
          <SerifText className="text-xl font-semibold text-foreground">{c.title}</SerifText>
          <Text className="text-base leading-6 text-foreground">{c.story}</Text>
          {c.defense ? <Text className="text-base leading-6 text-foreground">{c.defense}</Text> : null}
          {c.requests.map((reason, i) => (
            <Text key={i} className="text-sm leading-5 text-muted">
              Removal request: {reason}
            </Text>
          ))}
          <Button variant="secondary" onPress={() => (pressHaptic(), decide(c.id, 'restore'))}>
            It’s fine, keep it
          </Button>
          <Button
            variant="danger"
            onPress={() =>
              confirmDelete({ title: 'Remove this case?', message: 'It’s deleted for everyone and its links stop working.', confirmLabel: 'Remove', onConfirm: () => decide(c.id, 'remove') })
            }>
            Remove the case
          </Button>
        </Card>
      ))}
      {cases?.length ? null : (
        <Card>
          {!cases && !error ? <ActivityIndicator /> : null}
          <Text className="text-base text-muted">{cases ? 'Nothing to review.' : 'Loading the queue…'}</Text>
        </Card>
      )}
      {judges.length ? (
        <View className="gap-3">
          <SerifText className="text-2xl text-foreground">Hidden judges</SerifText>
          <Text className="text-sm leading-5 text-muted">
            Switched-off judges can’t be bought or picked. A judge goes on sale once it’s switched on and its store product is ready.
          </Text>
          <Card list>
            {judges.map((j) => (
              <View key={j.judge} className="flex-row items-center justify-between gap-3 py-3">
                <Text className="flex-1 text-base text-foreground">{judgeName(j.judge)}</Text>
                <Switch
                  testID={`judge-switch-${j.judge}`}
                  accessibilityLabel={`${judgeName(j.judge)} on sale`}
                  isSelected={j.enabled}
                  onSelectedChange={(on) => (pressHaptic(), toggleJudge(j.judge, on))}
                />
              </View>
            ))}
          </Card>
        </View>
      ) : null}
    </ScrollView>
    </View>
  );
}
