/* The shortcuts sheet: every key the page has, in one place, so no page has to print its keys.
 * `?` opens it, and so does the button beside your name. Opened with a key, it's simply there.
 *
 * It's mounted once, in App. While it's open the page's own keys are off (useKeyboardShortcuts). */

import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import { create } from 'zustand';
import { GO, type PageId } from '../../lib/route';
import { EVERYWHERE, PAGE_KEYS, type Shortcut } from './keys';
import './Shortcuts.css';

export const useShortcutsSheet = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

const Keys = ({ title, keys }: { title: string; keys: Shortcut[] }) => (
  <section>
    <h3>{title}</h3>
    <dl>
      {keys.map(([caps, does]) => (
        <div key={does}>
          <dt>
            {caps.map((cap) => (
              <kbd key={cap}>{cap}</kbd>
            ))}
          </dt>
          <dd>{does}</dd>
        </div>
      ))}
    </dl>
  </section>
);

export function Shortcuts({ page, titles }: { page: PageId; titles: Record<PageId, string> }) {
  const { open, setOpen } = useShortcutsSheet();
  const goTo: Shortcut[] = Object.entries(GO).map(([key, to]) => [['G', key.toUpperCase()], titles[to!.page]]);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Backdrop className="mn-keys-overlay" />
        <Dialog.Popup className="mn-keys">
          <header>
            <Dialog.Title>Shortcuts</Dialog.Title>
            <Dialog.Close className="mn-icon-btn" aria-label="Close">
              <X size={16} />
            </Dialog.Close>
          </header>
          <div className="mn-keys-cols">
            <div>
              {PAGE_KEYS[page].length > 0 && <Keys title={titles[page]} keys={PAGE_KEYS[page]} />}
              <Keys title="Everywhere" keys={EVERYWHERE} />
            </div>
            <Keys title="Go to" keys={goTo} />
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
