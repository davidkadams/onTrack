import type { CSSProperties, ReactNode } from 'react';
import { useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';

export interface CardProps {
  children: ReactNode;
  padding?: keyof Theme['spacing'];
  elevated?: boolean;
  style?: CSSProperties;
}

export function Card({ children, padding = 'xl', elevated = false, style }: CardProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  return (
    <div
      style={{
        ...styles.base,
        padding: theme.spacing[padding],
        boxShadow: elevated ? theme.elevation.medium : theme.elevation.none,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function getStyles(theme: Theme): { base: CSSProperties } {
  return {
    base: {
      backgroundColor: theme.color.surface,
      borderRadius: theme.radii.lg,
      border: `1px solid ${theme.color.border}`,
    },
  };
}
