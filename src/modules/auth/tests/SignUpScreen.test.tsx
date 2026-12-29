import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { Keyboard, ScrollView } from 'react-native';
import { ScreenStackHeaderConfig } from 'react-native-screens';

import { lightColors } from '../../../theme/tokens';
import { renderApp } from './renderApp';

beforeEach(() => {
    jest.useFakeTimers();
});

afterEach(() => {
    act(() => jest.runOnlyPendingTimers());
    jest.useRealTimers();
});

async function openSignUp() {
    await renderApp();
    fireEvent.press(screen.getByRole('link', { name: 'Sign up' }));
    act(() => jest.runAllTimers());
}

test('opens sign-up from login with a separate, disabled sticky CTA', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss');
    await openSignUp();

    expect(dismiss).toHaveBeenCalled();
    dismiss.mockRestore();
    expect(screen.getByRole('header', { name: 'Create your account' })).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'RecipeApp logo' })).toBeOnTheScreen();
    const content = within(screen.UNSAFE_getAllByType(ScrollView).slice(-1)[0]);
    expect(content.getByLabelText('Confirm password')).toBeOnTheScreen();
    expect(content.queryByRole('button', { name: 'Create account' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Create account' })).toBeDisabled();
});

test('shows the native back header on sign-up while keeping login headerless', async () => {
    await openSignUp();

    const headers = screen.UNSAFE_getAllByType(ScreenStackHeaderConfig);
    expect(headers[0].props.hidden).toBe(true);
    const signUpHeader = headers[headers.length - 1];
    expect(signUpHeader.props.hidden).toBe(false);
    expect(signUpHeader.props.hideBackButton).toBe(false);
    expect(signUpHeader.props.title).toBe('');
    expect(signUpHeader.props.color).toBe(lightColors.primary);
});

test('validates password confirmation and updates CTA availability as values change', async () => {
    await openSignUp();
    const email = screen.getByLabelText('Email address');
    const password = screen.getByLabelText('Password');
    const confirmation = screen.getByLabelText('Confirm password');
    const button = screen.getByRole('button', { name: 'Create account' });

    fireEvent.changeText(email, 'not-an-email');
    fireEvent.changeText(password, 'short');
    fireEvent.changeText(confirmation, 'different');
    expect(screen.getAllByText('Use at least 8 characters.')).toHaveLength(2);
    expect(screen.getByText('Passwords do not match.')).toBeOnTheScreen();
    expect(button).toBeDisabled();

    fireEvent.changeText(email, 'cook@example.com');
    fireEvent.changeText(password, 'recipe-passphrase');
    fireEvent.changeText(confirmation, 'recipe-passphrase');
    expect(button).toBeEnabled();
    expect(screen.queryByText('Passwords do not match.')).toBeNull();

    fireEvent.changeText(password, 'changed-password');
    expect(button).toBeDisabled();
    expect(screen.queryByRole('alert')).toBeNull();
});

test('shows a secondary prompt with only the emphasized sign-in link pressable', async () => {
    await openSignUp();

    const prompt = screen.getByText('Already have an account?', { exact: false });
    expect(prompt).toHaveStyle({ color: lightColors.muted });
    expect(prompt.props.onPress).toBeUndefined();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveStyle({
        color: lightColors.primary,
        fontWeight: '700',
        textDecorationLine: 'underline',
    });
    expect(screen.queryByRole('button', { name: 'Already have an account? Sign in' })).toBeNull();
});

test('dismisses the keyboard and returns to sign-in without creating another sign-up route', async () => {
    await openSignUp();
    const dismiss = jest.spyOn(Keyboard, 'dismiss');
    fireEvent.press(screen.getByRole('link', { name: 'Sign in' }));
    expect(dismiss).toHaveBeenCalled();
    dismiss.mockRestore();
    act(() => jest.runAllTimers());

    expect(screen.getByRole('header', { name: 'Welcome back' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Create your account' })).toBeNull();
});
