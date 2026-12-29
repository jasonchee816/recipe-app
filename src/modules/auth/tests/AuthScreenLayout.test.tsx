import { render, screen } from '@testing-library/react-native';
import { ScrollView, StyleSheet } from 'react-native';

import { Screen } from '../../../components/Screen/Screen';
import { spacing } from '../../../theme/tokens';
import { AuthScreenLayout } from '../views/AuthScreenLayout';

test('uses a single small top gap without stacking inner top padding', () => {
    render(
        <AuthScreenLayout
            title='Create your account'
            description='Make room for your favourite recipes.'
            submitLabel='Create account'
            canSubmit={false}
            onSubmit={jest.fn()}
        />,
    );

    const scrollStyle = StyleSheet.flatten(
        screen.UNSAFE_getByType(ScrollView).props.contentContainerStyle,
    );
    const innerStyle = StyleSheet.flatten(
        screen.UNSAFE_getByType(Screen).props.children.props.style,
    );
    expect(scrollStyle.paddingTop).toBe(spacing.sm);
    expect(innerStyle.paddingTop).toBeUndefined();
    expect(innerStyle.paddingVertical).toBeUndefined();
    expect(innerStyle.paddingBottom).toBe(spacing.md);
});
