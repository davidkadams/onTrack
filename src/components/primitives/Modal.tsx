import { useMemo } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { Card } from './Card';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: number;
}

/** Generic themed overlay + card container — the base `ConfirmDialog` is
 * built on, and what `EditPlanModal` uses directly for arbitrary content
 * (the rep-list editor) rather than the fixed title/message/actions shape
 * a confirm dialog needs. */
export function Modal({ open, onClose, children, maxWidth = 480 }: ModalProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  if (!open) return null;

  const stopPropagation = (e: MouseEvent) => e.stopPropagation();

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={{ width: '100%', maxWidth }} onClick={stopPropagation}>
        <Card padding="xl" elevated style={styles.card}>
          {children}
        </Card>
      </div>
    </div>
  );
}

function getStyles(theme: Theme): Record<'overlay' | 'card', CSSProperties> {
  return {
    overlay: {
      position: 'fixed',
      inset: 0,
      backgroundColor: theme.color.overlay,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: theme.spacing.xl,
      zIndex: theme.zIndex.overlay,
    },
    card: {
      display: 'flex',
      flexDirection: 'column',
      gap: theme.spacing.md,
      maxHeight: '85vh',
      overflowY: 'auto',
    },
  };
}
