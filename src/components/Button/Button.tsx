import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';

import { radii, spacing } from '../../theme/tokens';
import { useAppTheme } from '../../theme/useAppTheme';
import { AppText } from '../AppText/AppText';

export type ButtonProps = Omit<PressableProps, 'children'> & {
    label: string;
    variant?: 'primary' | 'secondary';
    loading?: boolean;
};

export function Button({
    label,
    variant = 'primary',
    loading = false,
    disabled = false,
    style,
    accessibilityState,
    ...props
}: ButtonProps) {
    const { colors } = useAppTheme();
    const unavailable = disabled || loading;
    const foreground = variant === 'primary' ? colors.onPrimary : colors.onSecondarySurface;

    return (
        <Pressable
            {...props}
            accessibilityRole='button'
            accessibilityLabel={props.accessibilityLabel ?? label}
            accessibilityState={{ ...accessibilityState, disabled: unavailable, busy: loading }}
            disabled={unavailable}
            style={state => [
                styles.button,
                {
                    backgroundColor:
                        variant === 'primary' ? colors.primary : colors.secondarySurface,
                },
                (state.pressed || unavailable) && styles.dimmed,
                typeof style === 'function' ? style(state) : style,
            ]}
        >
            {loading && <ActivityIndicator color={foreground} accessible={false} />}
            <AppText variant='label' style={[styles.label, { color: foreground }]}>
                {label}
            </AppText>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: {
        minHeight: 56,
        borderRadius: radii.pill,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
    },
    label: { flexShrink: 1, textAlign: 'center' },
    dimmed: { opacity: 0.6 },
});
