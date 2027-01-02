import { Button, TextArea } from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { MonoText } from '@/features/court/components/mono-text';
import { FormError } from '@/features/court/components/form-error';
import type { CourtCase, Statement } from '@/features/court/types/court';
import { choiceLabel } from '@/features/court/utils/verdicts';
import { cn } from '@/lib/cn';

export const STATEMENT_MAX = 120;
/** Same as the server's EXPLANATION_MIN. */
const EXPLAINED = 40;

interface JurorStatementsProps {
  courtCase: CourtCase;
  busy: string | null;
  error: string | null;
  onSend: (text: string) => Promise<boolean>;
  onDelete: () => void;
  onAgree: (key: string) => void;
  onMore: (statement: Statement) => void;
  onToggle: () => void;
}

/** One optional, short statement per juror, shown only to people who've cast a final vote. */
export function JurorStatements({ courtCase: c, busy, error, onSend, onDelete, onAgree, onMore, onToggle }: JurorStatementsProps) {
  const [text, setText] = useState('');
  const others = c.statements.filter((st) => st.key !== c.jurorOfTheCase?.key);

  const send = async () => {
    if (await onSend(text.trim())) setText('');
  };

  if (!c.statementsOn && !c.canTurnOffStatements) return null;

  return (
    <Section title="Juror comments">
      {c.statementsOff ? (
        <Card>
          <Text className="text-base text-foreground">Comments are turned off for this case.</Text>
        </Card>
      ) : null}

      {c.canMakeStatement && !c.statementsOff ? (
        <Card>
          <Text className="text-base font-semibold text-foreground">Explain your vote?</Text>
          <Text className="text-sm text-muted">{`Optional. One comment, no links or @tags. Light swearing is fine, but no F-word. Hate, abuse and harassment aren’t. ${EXPLAINED} characters or more earns 5 Jury Score points on public cases.`}</Text>
          <TextArea
            testID="statement-input"
            placeholder="Why I voted the way I did…"
            value={text}
            onChangeText={setText}
            maxLength={STATEMENT_MAX}
          />
          <Text className="text-xs text-muted">{STATEMENT_MAX - text.length} characters left</Text>
          <FormError text={error} />
          <Button testID="send-statement" variant="secondary" isDisabled={busy === 'statement' || text.trim().length < 2} onPress={() => (pressHaptic(), send())}>
            {busy === 'statement' ? 'Checking…' : 'Add my comment'}
          </Button>
        </Card>
      ) : null}

      {c.jurorOfTheCase ? (
        <Card>
          <MonoText className="text-xs tracking-widest text-gold">JUROR OF THE CASE</MonoText>
          <StatementBody statement={c.jurorOfTheCase} courtCase={c} busy={busy} onAgree={onAgree} onMore={onMore} onDelete={onDelete} />
        </Card>
      ) : null}

      {others.length > 0 ? (
        <Card list>
          {others.map((st) => (
            <View key={st.key} className="gap-2 py-3">
              <StatementBody statement={st} courtCase={c} busy={busy} onAgree={onAgree} onMore={onMore} onDelete={onDelete} />
            </View>
          ))}
        </Card>
      ) : null}

      {c.statements.length === 0 && c.statementsOn && !c.statementsOff && !c.canMakeStatement ? (
        <Text className="px-1 text-sm text-muted">No comments yet.</Text>
      ) : null}

      {c.canTurnOffStatements ? (
        <Card list>
          <ListRow title={c.statementsOff ? 'Turn comments back on' : 'Turn comments off'} subtitle="Either side can change this any time" onPress={onToggle} />
        </Card>
      ) : null}
    </Section>
  );
}

interface StatementBodyProps {
  statement: Statement;
  courtCase: CourtCase;
  busy: string | null;
  onAgree: (key: string) => void;
  onMore: (statement: Statement) => void;
  onDelete: () => void;
}

function StatementBody({ statement: st, courtCase, busy, onAgree, onMore, onDelete }: StatementBodyProps) {
  const vote = st.choice ? choiceLabel(st.choice, courtCase) : null;
  return (
    <View className="gap-2">
      {st.hidden ? <Text className="text-xs font-semibold text-danger">Hidden from others while it’s reviewed. You can appeal from your Profile tab.</Text> : null}
      <Text className="text-base leading-6 text-foreground">“{st.body}”</Text>
      <Text className="text-xs text-muted">
        {st.mine ? 'You' : 'A juror'}
        {vote ? ` · voted ${vote.toLowerCase()}` : ''}
        {st.flipped ? ' · flipped' : ''}
      </Text>
      <View className="flex-row items-center gap-3">
        <Pressable
          testID={`agree-${st.key}`}
          accessibilityRole="button"
          accessibilityLabel={`Agreed, ${st.agrees}`}
          isDisabled={st.agreed || st.mine || busy === `agree-${st.key}`}
          onPress={() => onAgree(st.key)}>
          <View className={cn('rounded-full px-3 py-1', st.agreed ? 'bg-gold' : 'bg-surface-secondary')}>
            <Text className={cn('text-sm font-semibold', st.agreed ? 'text-gold-ink' : 'text-foreground')}>
              Agreed{st.agrees > 0 ? ` · ${st.agrees}` : ''}
            </Text>
          </View>
        </Pressable>
        <View className="flex-1" />
        {st.mine ? (
          <Pressable testID="delete-statement" accessibilityRole="button" onPress={onDelete}>
            <Text className="text-sm text-muted">Delete</Text>
          </Pressable>
        ) : (
          <Pressable testID={`more-${st.key}`} accessibilityRole="button" accessibilityLabel="Report or block" onPress={() => onMore(st)}>
            <Text className="text-sm text-muted">Report</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
