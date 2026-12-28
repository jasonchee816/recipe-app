import { StyleSheet, Text, type TextProps } from 'react-native';

import { useAppTheme } from '../../theme/useAppTheme';

type AppTextProps = TextProps & {
    variant?: keyof typeof variants;
    tone?:
        | 'default'
        | 'muted'
        | 'primary'
        | 'secondary'
        | 'accent'
        | 'warning'
        | 'negative'
        | 'success';
};

export function AppText({ variant = 'body', tone = 'default', style, ...props }: AppTextProps) {
    const { colors } = useAppTheme();
    const color = tone === 'default' ? colors.text : colors[tone];

    return (
        <Text
            accessibilityRole={variant === 'title' || variant === 'heading' ? 'header' : undefined}
            {...props}
            style={[variants[variant], { color }, style]}
        />
    );
}

const variants = StyleSheet.create({
    title: { fontSize: 36, lineHeight: 42, fontWeight: '700', letterSpacing: -1 },
    heading: { fontSize: 26, lineHeight: 34, fontWeight: '700', letterSpacing: -0.5 },
    body: { fontSize: 16, lineHeight: 24 },
    label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
    caption: { fontSize: 13, lineHeight: 20 },
});
