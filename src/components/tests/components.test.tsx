import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { lightColors } from '../../theme/tokens';

import { AppText } from '../AppText/AppText';
import { Button } from '../Button/Button';
import { TextField } from '../TextField/TextField';

test('heading text is accessible and permits system text scaling', () => {
    render(<AppText variant='heading'>Your recipes</AppText>);

    const heading = screen.getByRole('header', { name: 'Your recipes' });
    expect(heading).toBeOnTheScreen();
    expect(heading.props.allowFontScaling).not.toBe(false);
});

test('button invokes its action', () => {
    const onPress = jest.fn();
    render(<Button label='Save recipe' onPress={onPress} />);
    fireEvent.press(screen.getByRole('button', { name: 'Save recipe' }));
    expect(onPress).toHaveBeenCalledTimes(1);
});

test('secondary buttons use semantic surface and foreground roles', () => {
    render(<Button label='Cancel' variant='secondary' />);
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveStyle({
        backgroundColor: lightColors.secondarySurface,
    });
    expect(screen.getByText('Cancel')).toHaveStyle({ color: lightColors.onSecondarySurface });
});

test.each(['primary', 'secondary', 'accent', 'warning', 'negative', 'success'] as const)(
    'text supports the semantic %s tone',
    tone => {
        render(<AppText tone={tone}>Status</AppText>);
        expect(screen.getByText('Status')).toHaveStyle({ color: lightColors[tone] });
    },
);

test.each([{ disabled: true }, { loading: true }])(
    'unavailable button blocks presses: %s',
    state => {
        const onPress = jest.fn();
        render(<Button label='Save recipe' onPress={onPress} {...state} />);
        const button = screen.getByRole('button', { name: 'Save recipe' });

        expect(button).toBeDisabled();
        expect(button.props.accessibilityState.busy).toBe(Boolean('loading' in state));
        fireEvent.press(button);
        expect(onPress).not.toHaveBeenCalled();
    },
);

test('text fields expose labels, validation errors, and focus styles', () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    render(<TextField label='Email' error='Check your email' onFocus={onFocus} onBlur={onBlur} />);
    const input = screen.getByLabelText('Email');

    expect(input.props.accessibilityHint).toBe('Check your email');
    expect(screen.getByText('Check your email')).toBeOnTheScreen();
    expect(screen.getByText('Check your email')).toHaveStyle({ color: lightColors.negative });
    fireEvent(input, 'focus', { nativeEvent: {} });
    fireEvent(input, 'blur', { nativeEvent: {} });
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
});

test('password visibility can be toggled without changing its value', () => {
    render(<TextField label='Password' secureTextEntry value='private' />);
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
    expect(screen.UNSAFE_getByType(FontAwesomeIcon).props.icon).toEqual(faEye);
    expect(screen.queryByText('Show')).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(false);
    expect(screen.getByLabelText('Password').props.value).toBe('private');
    expect(screen.UNSAFE_getByType(FontAwesomeIcon).props.icon).toEqual(faEyeSlash);
    expect(screen.queryByText('Hide')).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Hide password' }));
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
});

test('password visibility toggle is disabled for a non-editable field', () => {
    render(<TextField label='Password' secureTextEntry editable={false} />);
    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(toggle).toBeDisabled();
    fireEvent.press(toggle);
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
});

test('password visibility icon dims only while pressed', () => {
    render(<TextField label='Password' secureTextEntry />);
    const { style } = screen.UNSAFE_getByProps({ accessibilityLabel: 'Show password' }).props;

    expect(StyleSheet.flatten(style({ pressed: true }))).toMatchObject({
        minWidth: 48,
        minHeight: 48,
        opacity: 0.6,
    });
    expect(StyleSheet.flatten(style({ pressed: false })).opacity).toBeUndefined();
});
