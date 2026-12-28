export const spacing = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
} as const;

export const radii = {
    input: 18,
    card: 28,
    pill: 999,
} as const;

function createThemeColors(tokens: ColorTokens) {
    return {
        primary: tokens.primary.main,
        onPrimary: tokens.primary.onMain,
        secondary: tokens.secondary.main,
        secondarySurface: tokens.secondary.surface,
        onSecondarySurface: tokens.secondary.onSurface,
        accent: tokens.accent.main,
        accentSurface: tokens.accent.surface,
        onAccentSurface: tokens.accent.onSurface,
        warning: tokens.warning.main,
        warningSurface: tokens.warning.surface,
        negative: tokens.negative.main,
        negativeSurface: tokens.negative.surface,
        success: tokens.success.main,
        successSurface: tokens.success.surface,
        background: tokens.neutral.background,
        card: tokens.neutral.surface,
        text: tokens.neutral.text,
        muted: tokens.neutral.muted,
        border: tokens.neutral.border,
        // React Navigation's required notification role uses the negative family.
        notification: tokens.negative.main,
    };
}

export const lightColors = createThemeColors(lightColorTokens);
export const darkColors = createThemeColors(darkColorTokens);

export const typography = {
    title: 32,
    body: 16,
    bodyLineHeight: 24,
} as const;

export const layout = {
    contentMaxWidth: 720,
    formMaxWidth: 480,
} as const;
import { darkColorTokens, lightColorTokens, type ColorTokens } from './colorTokens';
