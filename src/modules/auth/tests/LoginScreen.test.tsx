import { fireEvent, screen, within } from '@testing-library/react-native';
import { ScrollView } from 'react-native';

import { lightColors } from '../../../theme/tokens';
import { renderApp } from './renderApp';

jest.mock('../../persistence/src/SQLiteAccountRepository', () => ({
    SQLiteAccountRepository: jest.fn().mockImplementation(() => ({
        findByEmail: jest.fn().mockResolvedValue(null),
    })),
}));

test('shows a secondary sign-up prompt with only the emphasized text pressable', async () => {
    await renderApp();

    const prompt = screen.getByText("Don't have an account?", { exact: false });
    expect(prompt).toHaveStyle({ color: lightColors.muted });
    expect(prompt.props.onPress).toBeUndefined();
    expect(screen.getByRole('link', { name: 'Sign up' })).toHaveStyle({
        color: lightColors.primary,
        fontWeight: '700',
        textDecorationLine: 'underline',
    });
    expect(screen.queryByRole('button', { name: 'Create an account' })).toBeNull();
});

test('keeps the form in scrolling content and a single CTA outside it', async () => {
    await renderApp();

    const content = within(screen.UNSAFE_getByType(ScrollView));
    expect(content.getByRole('header', { name: 'Welcome back' })).toBeOnTheScreen();
    expect(content.getByLabelText('Password')).toBeOnTheScreen();
    expect(content.queryByRole('button', { name: 'Sign in' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Sign in' })).toHaveLength(1);
});

test('keeps empty fields error-free and validates email as input changes', async () => {
    await renderApp();

    expect(screen.getByRole('header', { name: 'Welcome back' })).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'RecipeApp logo' })).toBeOnTheScreen();
    expect(screen.queryByText(/Good food\./)).toBeNull();
    expect(screen.queryByText('A little everyday delicious')).toBeNull();
    const button = screen.getByRole('button', { name: 'Sign in' });
    expect(button).toBeDisabled();
    fireEvent.press(button);
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent(screen.getByLabelText('Email address'), 'blur', { nativeEvent: {} });
    fireEvent(screen.getByLabelText('Password'), 'blur', { nativeEvent: {} });
    fireEvent(screen.getByLabelText('Password'), 'submitEditing');
    expect(screen.queryByText('Enter your email address.')).toBeNull();
    expect(screen.queryByText('Enter your password.')).toBeNull();

    fireEvent.changeText(screen.getByLabelText('Email address'), 'invalid');
    expect(screen.getByText('Enter a valid email address.')).toBeOnTheScreen();
    fireEvent.changeText(screen.getByLabelText('Email address'), '');
    expect(screen.queryByText('Enter a valid email address.')).toBeNull();
    expect(button).toBeDisabled();
});

test('enables the CTA only for valid details and disables it again when edited to invalid', async () => {
    await renderApp();
    const button = screen.getByRole('button', { name: 'Sign in' });
    const email = screen.getByLabelText('Email address');
    const password = screen.getByLabelText('Password');

    fireEvent.changeText(password, 'existing-password');
    expect(button).toBeDisabled();
    fireEvent.changeText(email, 'not-an-email');
    expect(button).toBeDisabled();
    fireEvent.changeText(email, 'cook@example.com');
    expect(button).toBeEnabled();
    fireEvent.changeText(password, '');
    expect(button).toBeDisabled();
    fireEvent.changeText(password, 'existing-password');
    expect(button).toBeEnabled();
    fireEvent.changeText(email, '  ');
    expect(button).toBeDisabled();
});

test('failed sign-in stays on login and reports the error', async () => {
    await renderApp();

    fireEvent.changeText(screen.getByLabelText('Email address'), 'cook@example.com');
    fireEvent.changeText(screen.getByLabelText('Password'), 'existing-password');
    fireEvent(screen.getByLabelText('Password'), 'submitEditing');

    expect(await screen.findByRole('alert')).toHaveTextContent(
        'The email or password is incorrect.',
    );
    expect(screen.getByRole('header', { name: 'Welcome back' })).toBeOnTheScreen();
});
