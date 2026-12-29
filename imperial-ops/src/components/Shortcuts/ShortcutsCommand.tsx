/* The shortcuts sheet in ⌘K, on every page's menu. */

import { Command } from 'cmdk';
import { Keyboard } from 'lucide-react';
import { useShortcutsSheet } from './Shortcuts';

export function ShortcutsCommand({ run }: { run: (fn: () => void) => () => void }) {
  const setOpen = useShortcutsSheet((s) => s.setOpen);
  return (
    <Command.Item value="shortcuts keys keyboard help" onSelect={run(() => setOpen(true))}>
      <Keyboard size={15} />
      Shortcuts
      <kbd>?</kbd>
    </Command.Item>
  );
}
