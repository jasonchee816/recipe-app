import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppLogo } from '../../../components/AppLogo/AppLogo';
import { AppText } from '../../../components/AppText/AppText';
import { KeyboardAwareButton } from '../../../components/KeyboardAwareButton/KeyboardAwareButton';
import { Screen } from '../../../components/Screen/Screen';
import { layout, radii, spacing } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme/useAppTheme';

type AuthScreenLayoutProps = PropsWithChildren<{
    title: string;
    description: string;
    submitLabel: string;
    canSubmit: boolean;
    pending?: boolean;
    onSubmit: () => void;
    notice?: string;
}>;

export function AuthScreenLayout({
    title,
    description,
    submitLabel,
    canSubmit,
    pending = false,
    onSubmit,
    notice,
    children,
}: AuthScreenLayoutProps) {
    const { colors } = useAppTheme();

    return (
        <Screen
            contentContainerStyle={styles.screenContent}
            footer={
                <KeyboardAwareButton
                    label={submitLabel}
                    disabled={!canSubmit || pending}
                    loading={pending}
                    onPress={onSubmit}
                    maxContentWidth={layout.formMaxWidth}
                />
            }
        >
            <View style={styles.content}>
                <View style={styles.brand}>
                    <AppLogo />
                    <AppText variant='label'>RecipeApp</AppText>
                </View>
                <View style={styles.introduction}>
                    <AppText variant='title'>{title}</AppText>
                    <AppText tone='muted'>{description}</AppText>
                </View>
                <View style={styles.form}>
                    {children}
                    {notice && (
                        <View style={[styles.notice, { backgroundColor: colors.secondarySurface }]}>
                            <AppText
                                accessibilityRole='alert'
                                accessibilityLiveRegion='polite'
                                style={{ color: colors.onSecondarySurface }}
                            >
                                {notice}
                            </AppText>
                        </View>
                    )}
                </View>
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    screenContent: { paddingTop: spacing.sm },
    content: {
        width: '100%',
        maxWidth: layout.formMaxWidth,
        alignSelf: 'center',
        gap: spacing.xl,
        paddingBottom: spacing.md,
    },
    brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    form: { gap: spacing.lg },
    introduction: { gap: spacing.sm },
    notice: { padding: spacing.md, borderRadius: radii.input },
});
