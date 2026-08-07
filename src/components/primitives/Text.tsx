import type { CSSProperties, ElementType, ReactNode } from 'react';
import { useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';

export type TextVariant = 'display' | 'title' | 'subtitle' | 'body' | 'caption' | 'mono';
export type TextColor =
  | 'primary'
  | 'secondary'
  | 'onAccent'
  | 'disabled'
  | 'ahead'
  | 'behind'
  | 'onTarget'
  | 'skipped'
  | 'warning'
  | 'danger'
  | 'logAction';

export interface TextProps {
  variant?: TextVariant;
  color?: TextColor;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  align?: CSSProperties['textAlign'];
  as?: ElementType;
  children: ReactNode;
}

/**
 * The only place font sizes/weights/colors get chosen from the type scale
 * — every screen composes text through this component instead of styling
 * spans/headings ad hoc. `getStyles(theme)` returns a plain style-object
 * map, deliberately shaped like a future `StyleSheet.create()` call for
 * the eventual RN port.
 */
export function Text({ variant = 'body', color = 'primary', weight, align, as, children }: TextProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  const Component = as ?? variantElement[variant];
  const style: CSSProperties = {
    ...styles[variant],
    color: colorStyle(theme, color),
    ...(weight ? { fontWeight: theme.type.weight[weight] } : null),
    ...(align ? { textAlign: align } : null),
  };

  return <Component style={style}>{children}</Component>;
}

// 'div' (not 'span') for caption/mono: these are used throughout the app
// as standalone lines stacked inside Cards, and sibling inline elements
// don't line-wrap. Flex/grid parents blockify children anyway, so this
// doesn't affect the handful of places these sit inside a flex row.
const variantElement: Record<TextVariant, ElementType> = {
  display: 'h1',
  title: 'h2',
  subtitle: 'h3',
  body: 'p',
  caption: 'div',
  mono: 'div',
};

function colorStyle(theme: Theme, color: TextColor): string {
  switch (color) {
    case 'primary':
      return theme.color.textPrimary;
    case 'secondary':
      return theme.color.textSecondary;
    case 'onAccent':
      return theme.color.textOnAccent;
    case 'disabled':
      return theme.color.textDisabled;
    case 'ahead':
      return theme.color.paceAhead;
    case 'behind':
      return theme.color.paceBehind;
    case 'onTarget':
      return theme.color.paceOnTarget;
    case 'skipped':
      return theme.color.paceSkipped;
    case 'warning':
      return theme.color.warning;
    case 'danger':
      return theme.color.danger;
    case 'logAction':
      return theme.color.logAction;
    default:
      return theme.color.textPrimary;
  }
}

function getStyles(theme: Theme): Record<TextVariant, CSSProperties> {
  return {
    display: {
      fontFamily: theme.type.fontFamily,
      fontSize: theme.type.size.display,
      fontWeight: theme.type.weight.bold,
      lineHeight: theme.type.lineHeight.tight,
      margin: 0,
    },
    title: {
      fontFamily: theme.type.fontFamily,
      fontSize: theme.type.size.xxl,
      fontWeight: theme.type.weight.semibold,
      lineHeight: theme.type.lineHeight.tight,
      margin: 0,
    },
    subtitle: {
      fontFamily: theme.type.fontFamily,
      fontSize: theme.type.size.lg,
      fontWeight: theme.type.weight.medium,
      lineHeight: theme.type.lineHeight.normal,
      margin: 0,
    },
    body: {
      fontFamily: theme.type.fontFamily,
      fontSize: theme.type.size.md,
      fontWeight: theme.type.weight.regular,
      lineHeight: theme.type.lineHeight.relaxed,
      margin: 0,
    },
    caption: {
      fontFamily: theme.type.fontFamily,
      fontSize: theme.type.size.sm,
      fontWeight: theme.type.weight.regular,
      lineHeight: theme.type.lineHeight.normal,
      margin: 0,
    },
    mono: {
      fontFamily: theme.type.monoFontFamily,
      fontSize: theme.type.size.md,
      fontWeight: theme.type.weight.medium,
      lineHeight: theme.type.lineHeight.normal,
      margin: 0,
      fontVariantNumeric: 'tabular-nums',
    },
  };
}
