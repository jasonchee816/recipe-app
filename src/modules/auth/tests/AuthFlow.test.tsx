import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Keychain from 'react-native-keychain';

import App from '../../../../App';
import { getEncryptedDatabase } from '../../persistence/src/EncryptedDatabase';
import { createTestDatabase } from '../../persistence/tests/sqliteTestDatabase';
import { deferred } from './fixtures';
import { renderApp } from './renderApp';

jest.mock('../../persistence/src/EncryptedDatabase', () => ({ getEncryptedDatabase: jest.fn() }));

let db: ReturnType<typeof createTestDatabase>;
const originalFetch = globalThis.fetch;

beforeEach(() => {
    db = createTestDatabase();
    jest.mocked(getEncryptedDatabase).mockReset().mockResolvedValue(db);
    globalThis.fetch = jest
        .fn()
        .mockRejectedValue(new Error('No network for local authentication.'));
});
afterEach(() => {
    db.close();
    globalThis.fetch = originalFetch;
});

function enterCredentials(password = 'recipe-password') {
    fireEvent.changeText(screen.getByLabelText('Email address'), 'cook@example.com');
    fireEvent.changeText(screen.getByLabelText('Password'), password);
}

async function createAccount() {
    fireEvent.press(screen.getByRole('link', { name: 'Sign up' }));
    await screen.findByRole('header', { name: 'Create your account' });
    enterCredentials();
    fireEvent.changeText(screen.getByLabelText('Confirm password'), 'recipe-password');
    fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByText('Signed in as cook@example.com.');
}

test('offline sign-up, logout, wrong password and login work with real SQLite', async () => {
    await renderApp();
    await createAccount();
    expect(Keychain.setGenericPassword).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByRole('header', { name: 'Welcome back' });
    expect(screen.getByLabelText('Password')).toHaveProp('value', '');
    enterCredentials('wrong-password');
    fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
        'The email or password is incorrect.',
    );
    enterCredentials();
    fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByText('Signed in as cook@example.com.');
    expect(Keychain.resetGenericPassword).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('remount restores the secure session without passwords or network access', async () => {
    const app = await renderApp();
    await createAccount();
    const saved = jest.mocked(Keychain.setGenericPassword).mock.calls[0][1];
    expect(saved).not.toContain('recipe-password');
    app.unmount();
    const restored = deferred<Awaited<ReturnType<typeof Keychain.getGenericPassword>>>();
    jest.mocked(Keychain.getGenericPassword).mockReturnValueOnce(restored.promise);
    render(<App />);
    expect(screen.queryByText('Signed in as cook@example.com.')).toBeNull();
    expect(screen.getByLabelText('Restoring your session')).toBeOnTheScreen();
    await act(async () => {
        restored.resolve({
            username: 'session',
            password: saved,
            service: 'test',
            storage: 'keychain',
        });
    });
    await screen.findByText('Signed in as cook@example.com.');
    expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('logout followed by remount stays signed out while the local account remains', async () => {
    const app = await renderApp();
    await createAccount();
    fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByRole('header', { name: 'Welcome back' });
    app.unmount();
    render(<App />);
    await screen.findByRole('header', { name: 'Welcome back' });
    expect(screen.queryByText('Signed in as cook@example.com.')).toBeNull();
    enterCredentials();
    fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByText('Signed in as cook@example.com.');
});

test('duplicate local account sign-up reports an error without entering the app', async () => {
    await renderApp();
    await createAccount();
    fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByRole('header', { name: 'Welcome back' });
    fireEvent.press(screen.getByRole('link', { name: 'Sign up' }));
    await screen.findByRole('header', { name: 'Create your account' });
    enterCredentials();
    fireEvent.changeText(screen.getByLabelText('Email address'), 'COOK@example.com');
    fireEvent.changeText(screen.getByLabelText('Confirm password'), 'recipe-password');
    fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
        'An account with this email already exists on this device.',
    );
    expect(screen.getByRole('header', { name: 'Create your account' })).toBeOnTheScreen();
});

test('pending submission disables inputs and prevents duplicate keyboard submits', async () => {
    const pending = deferred<typeof db>();
    jest.mocked(getEncryptedDatabase).mockReturnValueOnce(pending.promise);
    await renderApp();
    enterCredentials();
    fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    const button = screen.getByRole('button', { name: 'Sign in' });
    expect(button).toBeDisabled();
    expect(button).toHaveProp('accessibilityState', expect.objectContaining({ busy: true }));
    expect(screen.getByLabelText('Password')).toHaveProp('editable', false);
    fireEvent(screen.getByLabelText('Password'), 'submitEditing');
    expect(getEncryptedDatabase).toHaveBeenCalledTimes(1);
    await act(async () => {
        pending.resolve(db);
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
        'The email or password is incorrect.',
    );
    expect(button).toBeEnabled();
});

test('locked secure storage offers retry without deleting the session', async () => {
    jest.mocked(Keychain.getGenericPassword).mockRejectedValueOnce(new Error('Device locked'));
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Secure storage is unavailable/);
    expect(Keychain.resetGenericPassword).not.toHaveBeenCalled();
    fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByRole('header', { name: 'Welcome back' });
});

test('unmount prevents pending storage work from signing in or persisting a session', async () => {
    const pending = deferred<typeof db>();
    jest.mocked(getEncryptedDatabase).mockReturnValueOnce(pending.promise);
    const app = await renderApp();
    enterCredentials();
    fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    app.unmount();
    await act(async () => {
        pending.resolve(db);
    });
    expect(Keychain.setGenericPassword).not.toHaveBeenCalled();
});
