import { darkColorTokens, lightColorTokens } from '../colorTokens';
import { darkColors, lightColors } from '../tokens';

const themes = [
    { name: 'light', tokens: lightColorTokens, colors: lightColors },
    { name: 'dark', tokens: darkColorTokens, colors: darkColors },
];

function luminance(hex: string) {
    const channels = [1, 3, 5].map(offset => {
        const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(first: string, second: string) {
    const values = [luminance(first), luminance(second)];
    return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
}

test.each(themes)(
    '$name uses semantic colour families without duplicate positive/success names',
    ({ tokens }) => {
        expect(Object.keys(tokens).sort()).toEqual([
            'accent',
            'negative',
            'neutral',
            'primary',
            'secondary',
            'success',
            'warning',
        ]);
    },
);

test.each(themes)(
    '$name maps palette families to UI and navigation roles',
    ({ tokens, colors }) => {
        expect(colors).toMatchObject({
            primary: tokens.primary.main,
            onPrimary: tokens.primary.onMain,
            secondarySurface: tokens.secondary.surface,
            onSecondarySurface: tokens.secondary.onSurface,
            accentSurface: tokens.accent.surface,
            onAccentSurface: tokens.accent.onSurface,
            warning: tokens.warning.main,
            negative: tokens.negative.main,
            negativeSurface: tokens.negative.surface,
            success: tokens.success.main,
            background: tokens.neutral.background,
            card: tokens.neutral.surface,
            text: tokens.neutral.text,
            muted: tokens.neutral.muted,
            border: tokens.neutral.border,
            notification: tokens.negative.main,
        });
        for (const removed of ['danger', 'dangerSurface', 'lilac', 'yellow', 'accentText']) {
            expect(colors).not.toHaveProperty(removed);
        }
    },
);

test.each(themes)(
    '$name colour families provide readable foreground and surface pairs',
    ({ tokens }) => {
        const { neutral, ...families } = tokens;
        for (const family of Object.values(families)) {
            expect(contrast(family.main, family.onMain)).toBeGreaterThanOrEqual(4.5);
            expect(contrast(family.surface, family.onSurface)).toBeGreaterThanOrEqual(4.5);
            expect(contrast(family.main, neutral.background)).toBeGreaterThanOrEqual(4.5);
        }
        expect(contrast(neutral.text, neutral.background)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(neutral.muted, neutral.background)).toBeGreaterThanOrEqual(4.5);
    },
);

test('preserves existing light and dark UI colours', () => {
    expect(lightColors).toMatchObject({
        primary: '#495C28',
        onPrimary: '#FFFFFF',
        background: '#FAF9F6',
        card: '#FFFFFF',
        text: '#25271E',
        muted: '#64675D',
        border: '#D8DAD0',
        negative: '#A2382B',
        secondarySurface: '#EEE8F7',
        accentSurface: '#F6EDBC',
    });
    expect(darkColors).toMatchObject({
        primary: '#C1D49A',
        onPrimary: '#222D14',
        background: '#191C16',
        card: '#242820',
        text: '#F5F4EB',
        muted: '#B9BEB0',
        border: '#545B4B',
        negative: '#FFB4A5',
        secondarySurface: '#383044',
        accentSurface: '#393621',
    });
});
