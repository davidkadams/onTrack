import type { ButtonHTMLAttributes, CSSProperties } from 'react';
import { useMemo, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'logAction';
export type ButtonSize = 'md' | 'lg' | 'xl';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'color'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

/**
 * The one place button visuals are defined — every button in the app
 * should be this component, never a bare `<button>`. `logAction` is its
 * own variant (not just a color prop) because it's reserved exclusively
 * for LOG REP — see `theme/tokens.ts#logAction` for why that separation
 * matters: START and LOG REP must never be visually confusable.
 */
export function Button({ variant = 'primary', size = 'md', fullWidth, disabled, ...rest }: ButtonProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const [pressed, setPressed] = useState(false);

  const style: CSSProperties = {
    ...styles.base,
    ...styles.sizes[size],
    ...(fullWidth ? { width: '100%' } : null),
    ...(disabled ? styles.variantsDisabled[variant] : pressed ? styles.variantsPressed[variant] : styles.variants[variant]),
  };

  return (
    <button
      {...rest}
      disabled={disabled}
      style={style}
      onPointerDown={(e) => {
        setPressed(true);
        rest.onPointerDown?.(e);
      }}
      onPointerUp={(e) => {
        setPressed(false);
        rest.onPointerUp?.(e);
      }}
      onPointerLeave={(e) => {
        setPressed(false);
        rest.onPointerLeave?.(e);
      }}
    />
  );
}

function getStyles(theme: Theme) {
  const base: CSSProperties = {
    fontFamily: theme.type.fontFamily,
    fontWeight: theme.type.weight.semibold,
    borderRadius: theme.radii.md,
    border: 'none',
    cursor: 'pointer',
    transition: `background-color ${theme.duration.fast}ms ease, transform ${theme.duration.fast}ms ease, opacity ${theme.duration.fast}ms ease`,
  };

  const sizes: Record<ButtonSize, CSSProperties> = {
    md: {
      fontSize: theme.type.size.md,
      padding: `${theme.spacing.sm}px ${theme.spacing.xl}px`,
    },
    lg: {
      fontSize: theme.type.size.lg,
      padding: `${theme.spacing.md}px ${theme.spacing.xxl}px`,
    },
    xl: {
      fontSize: theme.type.size.xl,
      padding: `${theme.spacing.xl}px ${theme.spacing.xxl}px`,
    },
  };

  const variants: Record<ButtonVariant, CSSProperties> = {
    primary: { backgroundColor: theme.color.accent, color: theme.color.textOnAccent },
    secondary: {
      backgroundColor: theme.color.surfaceElevated,
      color: theme.color.textPrimary,
      border: `1px solid ${theme.color.border}`,
    },
    ghost: { backgroundColor: 'transparent', color: theme.color.accent },
    danger: { backgroundColor: theme.color.danger, color: theme.color.textOnAccent },
    logAction: { backgroundColor: theme.color.logAction, color: theme.color.textOnAccent },
  };

  const variantsPressed: Record<ButtonVariant, CSSProperties> = {
    primary: { ...variants.primary, backgroundColor: theme.color.accentPressed, transform: 'scale(0.98)' },
    secondary: { ...variants.secondary, backgroundColor: theme.color.border, transform: 'scale(0.98)' },
    ghost: { ...variants.ghost, backgroundColor: theme.color.accentSubtle, transform: 'scale(0.98)' },
    danger: { ...variants.danger, opacity: 0.85, transform: 'scale(0.98)' },
    logAction: { ...variants.logAction, backgroundColor: theme.color.logActionPressed, transform: 'scale(0.98)' },
  };

  const variantsDisabled: Record<ButtonVariant, CSSProperties> = {
    primary: { backgroundColor: theme.color.border, color: theme.color.textDisabled, cursor: 'not-allowed' },
    secondary: {
      backgroundColor: theme.color.surface,
      color: theme.color.textDisabled,
      cursor: 'not-allowed',
      border: `1px solid ${theme.color.border}`,
    },
    ghost: { backgroundColor: 'transparent', color: theme.color.textDisabled, cursor: 'not-allowed' },
    danger: { backgroundColor: theme.color.border, color: theme.color.textDisabled, cursor: 'not-allowed' },
    logAction: { backgroundColor: theme.color.border, color: theme.color.textDisabled, cursor: 'not-allowed' },
  };

  return { base, sizes, variants, variantsPressed, variantsDisabled };
}
