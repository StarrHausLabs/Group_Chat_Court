import { Alert, Platform } from 'react-native';

import { usePickerStore } from '@/features/settings/store/picker-store';
import { buzz } from '@/lib/haptics';

type ConfirmDeleteOptions = {
  /** Dialog title, e.g. "Delete workout?". */
  title?: string;
  /** Optional explanatory line, e.g. "This can't be undone.". */
  message?: string;
  /** Label for the destructive button (default "Delete"). */
  confirmLabel?: string;
  /** Runs ONLY if the user confirms. */
  onConfirm: () => void;
};

/**
 * Confirm before a destructive action. EVERY delete / remove / clear MUST go through this —
 * never delete directly on tap. Shows the native confirm dialog with a red destructive
 * button + Cancel, plus a warning haptic.
 *
 *   onPress={() => confirmDelete({ title: 'Delete workout?', onConfirm: () => removeWorkout(id) })}
 */
export function confirmDelete({ title = 'Delete?', message, confirmLabel = 'Delete', onConfirm }: ConfirmDeleteOptions): void {
  buzz.warning();
  ask(title, message, confirmLabel, 'destructive', onConfirm);
}

// Alert does nothing on web, so the browser's own dialogs stand in for it there.
function ask(title: string, message: string | undefined, label: string, style: 'default' | 'destructive', onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm([title, message].filter(Boolean).join('\n\n'))) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: label, style, onPress: onConfirm },
  ]);
}

/** Confirm a step that can't be taken back but deletes nothing. */
export function confirmAction({ title, message, confirmLabel, onConfirm }: { title: string; message: string; confirmLabel: string; onConfirm: () => void }): void {
  ask(title, message, confirmLabel, 'default', onConfirm);
}

/** Show a short explanation. */
export function explain(title: string, message?: string): void {
  if (Platform.OS === 'web') window.alert([title, message].filter(Boolean).join('\n\n'));
  else Alert.alert(title, message);
}

/** Ask for a yes or no and wait for the answer. Cancel counts as no. */
export function agree({ title, message, confirmLabel }: { title: string; message: string; confirmLabel: string }): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm([title, message].join('\n\n')));
  return new Promise((resolve) =>
    Alert.alert(
      title,
      message,
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}

/** Pick one of a few short options, e.g. a report reason. iPhone's own dialog scrolls; Android's stops at 3 buttons, so it gets a sheet. */
export function chooseOne({ title, message, options, onPick }: { title: string; message?: string; options: string[]; onPick: (option: string) => void }): void {
  if (Platform.OS !== 'ios') return usePickerStore.getState().open({ title, message, options, onPick });
  Alert.alert(title, message, [...options.map((o) => ({ text: o, onPress: () => onPick(o) })), { text: 'Cancel', style: 'cancel' as const }]);
}
