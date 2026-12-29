import { HeaderHeightContext } from '@react-navigation/elements';
import { render, screen } from '@testing-library/react-native';
import { KeyboardAvoidingView, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '../AppText/AppText';
import { Screen } from '../Screen/Screen';
import { spacing } from '../../theme/tokens';

test('uses the native header height for keyboard avoidance without a duplicate top inset', () => {
    render(
        <HeaderHeightContext.Provider value={88}>
            <Screen footer={<AppText>Submit</AppText>}>
                <AppText>Form</AppText>
            </Screen>
        </HeaderHeightContext.Provider>,
    );

    expect(screen.UNSAFE_getByType(SafeAreaView).props.edges).toEqual(['left', 'right']);
    expect(screen.UNSAFE_getByType(KeyboardAvoidingView).props.keyboardVerticalOffset).toBe(88);
});

test('keeps the top safe area for headerless screens', () => {
    render(
        <Screen>
            <AppText>Content</AppText>
        </Screen>,
    );

    expect(screen.UNSAFE_getByType(SafeAreaView).props.edges).toEqual([
        'top',
        'left',
        'right',
        'bottom',
    ]);
    expect(screen.UNSAFE_getByType(KeyboardAvoidingView).props.keyboardVerticalOffset).toBe(0);
});

test('allows tighter top spacing without changing horizontal or bottom padding', () => {
    render(
        <Screen contentContainerStyle={{ paddingTop: spacing.sm }}>
            <AppText>Content</AppText>
        </Screen>,
    );

    expect(
        StyleSheet.flatten(screen.UNSAFE_getByType(ScrollView).props.contentContainerStyle),
    ).toMatchObject({ padding: spacing.lg, paddingTop: spacing.sm });
});
