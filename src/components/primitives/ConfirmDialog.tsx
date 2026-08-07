import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Text } from './Text';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Renders the confirm button as `danger` instead of `primary` — use for
   * actions that lose progress or otherwise can't be undone. */
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Themed modal confirmation, built on the generic `Modal` primitive rather
 * than the browser's native `confirm()`. Used sparingly — only for "End
 * Workout" in this app, since that's the one action that's both
 * destructive and irreversible (nothing persists).
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  return (
    <Modal open={open} onClose={onCancel} maxWidth={360}>
      <Text variant="subtitle">{title}</Text>
      {message && (
        <Text variant="body" color="secondary">
          {message}
        </Text>
      )}
      <div style={styles.actions}>
        <Button variant="secondary" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant={destructive ? 'danger' : 'primary'} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

function getStyles(theme: Theme): Record<'actions', CSSProperties> {
  return {
    actions: {
      display: 'flex',
      justifyContent: 'flex-end',
      gap: theme.spacing.sm,
    },
  };
}
