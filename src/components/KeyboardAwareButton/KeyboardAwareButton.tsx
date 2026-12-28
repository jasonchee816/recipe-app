import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { layout, spacing } from '../../theme/tokens';
import { useAppTheme } from '../../theme/useAppTheme';
import { Button, type ButtonProps } from '../Button/Button';
import { useKeyboardVisible } from '../hooks/useKeyboardVisible';

type KeyboardAwareButtonProps = ButtonProps & {
    maxContentWidth?: number;
};

/**
 * Place in Screen's footer slot, not inside its ScrollView.
 * Screen handles keyboard avoidance; this component handles the safe-area inset
 * without adding a home-indicator gap above an open keyboard.
 */
export function KeyboardAwareButton({
    maxContentWidth = layout.contentMaxWidth,
    ...buttonProps
}: KeyboardAwareButtonProps) {
    const { colors } = useAppTheme();
    const { bottom } = useSafeAreaInsets();
    const keyboardVisible = useKeyboardVisible();

    return (
        <View
            style={[
                styles.footer,
                {
                    backgroundColor: colors.background,
                    paddingBottom: spacing.md + (keyboardVisible ? 0 : bottom),
                },
            ]}
        >
            <View style={[styles.content, { maxWidth: maxContentWidth }]}>
                <Button {...buttonProps} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
    content: { width: '100%', alignSelf: 'center' },
});
