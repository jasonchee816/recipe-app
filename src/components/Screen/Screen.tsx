import { HeaderHeightContext } from '@react-navigation/elements';
import { useContext, type PropsWithChildren, type ReactNode } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    type StyleProp,
    type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { layout, spacing } from '../../theme/tokens';
import { useAppTheme } from '../../theme/useAppTheme';

type ScreenProps = PropsWithChildren<{
    /** Rendered outside the scrolling content, within the keyboard-avoiding area.
     * The footer is responsible for its own bottom safe-area inset.
     */
    footer?: ReactNode;
    contentContainerStyle?: StyleProp<ViewStyle>;
}>;

export function Screen({ children, footer, contentContainerStyle }: ScreenProps) {
    const theme = useAppTheme();
    const headerHeight = useContext(HeaderHeightContext) ?? 0;

    return (
        <SafeAreaView
            edges={[
                ...(headerHeight > 0 ? [] : (['top'] as const)),
                'left',
                'right',
                ...(footer ? [] : (['bottom'] as const)),
            ]}
            style={[styles.container, { backgroundColor: theme.colors.background }]}
        >
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={headerHeight}
            >
                <ScrollView
                    style={styles.container}
                    contentContainerStyle={[styles.content, contentContainerStyle]}
                    keyboardDismissMode='on-drag'
                    keyboardShouldPersistTaps='handled'
                >
                    {children}
                </ScrollView>
                {footer}
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flexGrow: 1,
        width: '100%',
        maxWidth: layout.contentMaxWidth,
        alignSelf: 'center',
        padding: spacing.lg,
    },
});
