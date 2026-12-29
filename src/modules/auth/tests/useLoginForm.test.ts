import { act, renderHook } from '@testing-library/react-native';

import { useLoginForm, validateLogin } from '../src/useLoginForm';
import { AuthError } from '../src/authUtils';
import { authMock } from './authMock';

jest.mock('../src/useAuth', () => require('./authMock'));

test('requires an email and password', () => {
    expect(validateLogin({ email: '  ', password: '' })).toEqual({
        email: 'Enter your email address.',
        password: 'Enter your password.',
    });
});

test.each(['not-an-email', 'a@', 'a @example.com'])('rejects invalid email %s', email => {
    expect(validateLogin({ email, password: 'existing-password' }).email).toBeDefined();
});

test('accepts trimmed email and does not impose signup password requirements', () => {
    expect(validateLogin({ email: '  cook@example.com  ', password: 'x' })).toEqual({});
});

test('validates populated fields immediately and hides errors when cleared', () => {
    const { result } = renderHook(() => useLoginForm());

    expect(result.current.errors.email).toBeUndefined();
    expect(result.current.isValid).toBe(false);
    act(() => result.current.setField('email', 'not-an-email'));
    expect(result.current.errors.email).toBe('Enter a valid email address.');
    expect(result.current.errors.password).toBeUndefined();

    act(() => result.current.submit());
    expect(result.current.errors.password).toBeUndefined();
    expect(result.current.notice).toBeUndefined();

    act(() => result.current.setField('email', 'cook@example.com'));
    expect(result.current.errors.email).toBeUndefined();
    act(() => result.current.setField('email', 'invalid'));
    expect(result.current.errors.email).toBeDefined();
    act(() => result.current.setField('email', ''));
    expect(result.current.errors.email).toBeUndefined();
    expect(result.current.isValid).toBe(false);
});

test('submits credentials and shows safe service errors, clearing them when edited', async () => {
    authMock.signIn.mockRejectedValueOnce(new AuthError('The email or password is incorrect.'));
    const { result } = renderHook(() => useLoginForm());
    act(() => {
        result.current.setField('email', 'cook@example.com');
        result.current.setField('password', 'an-existing-password');
    });
    await act(async () => result.current.submit());

    expect(result.current.isValid).toBe(true);
    expect(authMock.signIn).toHaveBeenCalledWith(
        {
            email: 'cook@example.com',
            password: 'an-existing-password',
        },
        expect.any(AbortSignal),
    );
    expect(result.current.notice).toBe('The email or password is incorrect.');

    act(() => result.current.setField('password', 'updated-password'));
    expect(result.current.notice).toBeUndefined();
});
