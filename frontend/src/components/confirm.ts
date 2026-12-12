import { useCallback } from 'react';
import { useIonActionSheet } from '@ionic/react';
import { hapticWarning } from '../utils/haptics';

export interface ConfirmOptions {
  /** Short question, e.g. "Cancel this session?" */
  header: string;
  /** One line explaining the consequence. */
  message?: string;
  /** Label of the confirming button, e.g. "Cancel Session". */
  confirmLabel: string;
  /** Label of the safe button. */
  cancelLabel?: string;
  /** Red, destructive styling for the confirming button. */
  destructive?: boolean;
}

/**
 * iOS action-sheet confirmation for destructive or irreversible actions.
 * Resolves true only when the confirming button is tapped.
 */
export function useConfirm() {
  const [present] = useIonActionSheet();

  return useCallback(
    (opts: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        if (opts.destructive) hapticWarning();
        let settled = false;
        const settle = (value: boolean) => {
          if (settled) return;
          settled = true;
          resolve(value);
        };
        void present({
          header: opts.header,
          subHeader: opts.message,
          cssClass: 'sb-action-sheet',
          buttons: [
            {
              text: opts.confirmLabel,
              role: opts.destructive ? 'destructive' : undefined,
              handler: () => settle(true),
            },
            {
              text: opts.cancelLabel ?? 'Not now',
              role: 'cancel',
              handler: () => settle(false),
            },
          ],
          onDidDismiss: () => settle(false),
        });
      }),
    [present],
  );
}

export interface ActionMenuItem {
  text: string;
  destructive?: boolean;
  onSelect: () => void;
}

/** iOS action sheet listing a few actions (what a "…" button should open), plus Cancel. */
export function useActionMenu() {
  const [present] = useIonActionSheet();
  return useCallback(
    (header: string | undefined, items: ActionMenuItem[]) => {
      void present({
        header,
        cssClass: 'sb-action-sheet',
        buttons: [
          ...items.map((item) => ({
            text: item.text,
            role: item.destructive ? 'destructive' : undefined,
            handler: () => {
              // Run after the sheet closes so a follow-up sheet or page can open cleanly
              window.setTimeout(item.onSelect, 0);
            },
          })),
          { text: 'Cancel', role: 'cancel' },
        ],
      });
    },
    [present],
  );
}
