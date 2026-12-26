import { ActivityIndicator, Text, View } from "react-native";

import { Pressable } from "@/components/pressable";
import type { Choice } from "@/features/court/types/court";
import { CHOICES } from "@/features/court/utils/verdicts";
import { cn } from "@/lib/cn";

const EDGE: Record<Choice, string> = {
  guilty: "border-guilty",
  not_guilty: "border-innocent",
  both: "border-split",
  evidence: "border-rule",
};

const INK: Record<Choice, string> = {
  guilty: "text-guilty",
  not_guilty: "text-innocent",
  both: "text-split",
  evidence: "text-foreground",
};

interface VoteGridProps {
  onVote: (choice: Choice) => void;
  pending: Choice | null;
}

export function VoteGrid({ onVote, pending }: VoteGridProps) {
  return (
    <View className="gap-3">
      {[CHOICES.slice(0, 2), CHOICES.slice(2)].map((row) => (
        <View key={row[0].value} className="flex-row gap-3">
          {row.map((c) => (
            <View key={c.value} className="flex-1">
              <Pressable
                testID={`vote-${c.value.replace("_", "-")}`}
                accessibilityRole="button"
                accessibilityLabel={`Vote ${c.label}`}
                isDisabled={pending !== null}
                onPress={() => onVote(c.value)}
              >
                <View
                  className={cn(
                    "min-h-20 justify-center gap-1 rounded-xl border-2 bg-surface p-4",
                    EDGE[c.value],
                  )}
                >
                  {pending === c.value ? (
                    <ActivityIndicator />
                  ) : (
                    <>
                      <Text
                        className={cn(
                          "text-lg font-black uppercase",
                          INK[c.value],
                        )}
                      >
                        {c.label}
                      </Text>
                      <Text className="text-xs text-muted">{c.hint}</Text>
                    </>
                  )}
                </View>
              </Pressable>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
