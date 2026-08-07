import type { CSSProperties, ReactNode } from 'react';
import { useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';

export interface ScreenContainerProps {
  children: ReactNode;
  centered?: boolean;
}

/** Top-level layout wrapper every screen renders into — background color,
 * safe max-width, and base padding all come from theme tokens here rather
 * than being repeated per screen. */
export function ScreenContainer({ children, centered = false }: ScreenContainerProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  return (
    <div style={styles.outer}>
      <div style={{ ...styles.inner, ...(centered ? styles.centered : null) }}>{children}</div>
    </div>
  );
}

function getStyles(theme: Theme): Record<'outer' | 'inner' | 'centered', CSSProperties> {
  return {
    outer: {
      minHeight: '100vh',
      width: '100%',
      backgroundColor: theme.color.background,
      display: 'flex',
      justifyContent: 'center',
    },
    inner: {
      width: '100%',
      maxWidth: 560,
      padding: theme.spacing.xl,
      display: 'flex',
      flexDirection: 'column',
      gap: theme.spacing.xl,
      boxSizing: 'border-box',
    },
    centered: {
      justifyContent: 'center',
      minHeight: '100vh',
    },
  };
}
