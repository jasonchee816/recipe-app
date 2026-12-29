import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '../../../components/Screen/Screen';
import { AppText } from '../../../components/AppText/AppText';
import { Button } from '../../../components/Button/Button';
import { useAuth } from '../../auth/src/useAuth';
import { useSignOut } from '../../auth/src/useSignOut';
import { spacing, typography } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme/useAppTheme';

export function WelcomeScreen() {
    const theme = useAppTheme();
    const auth = useAuth();
    const logout = useSignOut();

    return (
        <Screen>
            <View style={styles.content}>
                <Text
                    accessibilityRole='header'
                    style={[styles.title, { color: theme.colors.text }]}
                >
                    RecipeApp
                </Text>
                <Text style={[styles.description, { color: theme.colors.text }]}>
                    A place for your recipes, ingredients, and cooking steps.
                </Text>
                <AppText>Signed in{auth.user?.email ? ` as ${auth.user.email}` : ''}.</AppText>
                <AppText tone='muted'>Your recipe collection is coming next.</AppText>
                <AppText variant='caption' tone='muted'>
                    Your account is local to this device.
                </AppText>
                {(logout.error || auth.notice) && (
                    <AppText accessibilityRole='alert'>{logout.error ?? auth.notice}</AppText>
                )}
                <Button label='Sign out' loading={logout.pending} onPress={logout.signOut} />
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    content: {
        flex: 1,
        justifyContent: 'center',
        gap: spacing.md,
    },
    title: {
        fontSize: typography.title,
        fontWeight: '700',
    },
    description: {
        fontSize: typography.body,
        lineHeight: typography.bodyLineHeight,
    },
});
