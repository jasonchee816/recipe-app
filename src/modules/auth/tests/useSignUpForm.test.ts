import { act, renderHook } from '@testing-library/react-native';

import { useSignUpForm, validateSignUp } from '../src/useSignUpForm';
import { AuthError } from '../src/authUtils';
import { authMock } from './authMock';

jest.mock('../src/useAuth', () => require('./authMock'));

const validValues = {
    email: 'cook@example.com',
    password: 'recipe-passphrase',
    confirmPassword: 'recipe-passphrase',
};

test('requires all sign-up fields', () => {
    expect(validateSignUp({ email: '', password: '', confirmPassword: '' })).toEqual({
        email: 'Enter your email address.',
        password: 'Create a password.',
        confirmPassword: 'Confirm your password.',
    });
});

test('validates email format and password length', () => {
    expect(validateSignUp({ ...validValues, email: 'not-an-email' }).email).toBeDefined();
    expect(
        validateSignUp({ ...validValues, password: 'short', confirmPassword: 'short' }).password,
    ).toBe('Use at least 8 characters.');
    expect(
        validateSignUp({ ...validValues, password: '12345678', confirmPassword: '12345678' }),
    ).toEqual({});
});

test('password confirmation uses an exact match without trimming', () => {
    expect(
        validateSignUp({ ...validValues, confirmPassword: `${validValues.password} ` })
            .confirmPassword,
    ).toBe('Passwords do not match.');
    expect(validateSignUp({ ...validValues, email: '  cook@example.com  ' })).toEqual({});
});

test('only shows errors for populated fields but requires every field for validity', () => {
    const { result } = renderHook(() => useSignUpForm());
    expect(result.current.isValid).toBe(false);
    expect(result.current.errors.email).toBeUndefined();

    act(() => result.current.submit());
    expect(result.current.errors.password).toBeUndefined();
    expect(result.current.errors.confirmPassword).toBeUndefined();
    expect(result.current.notice).toBeUndefined();

    act(() => result.current.setField('email', 'invalid'));
    expect(result.current.errors.email).toBe('Enter a valid email address.');
    act(() => result.current.setField('password', 'short'));
    expect(result.current.errors.password).toBe('Use at least 8 characters.');

    act(() => {
        result.current.setField('email', validValues.email);
        result.current.setField('password', validValues.password);
        result.current.setField('confirmPassword', validValues.confirmPassword);
    });
    expect(result.current.isValid).toBe(true);
    expect(result.current.errors.email).toBeUndefined();

    act(() => result.current.setField('password', 'a-different-password'));
    expect(result.current.isValid).toBe(false);
    expect(result.current.errors.confirmPassword).toBe('Passwords do not match.');

    act(() => result.current.setField('confirmPassword', ''));
    expect(result.current.errors.confirmPassword).toBeUndefined();
    expect(result.current.isValid).toBe(false);
    act(() => {
        result.current.setField('email', '');
        result.current.setField('password', '');
    });
    expect(result.current.errors.email).toBeUndefined();
    expect(result.current.errors.password).toBeUndefined();
});

test('submits only email/password and clears service errors when edited', async () => {
    authMock.signUp.mockRejectedValueOnce(
        new AuthError('Choose a stronger password and try again.'),
    );
    const { result } = renderHook(() => useSignUpForm());
    act(() => {
        result.current.setField('email', validValues.email);
        result.current.setField('password', validValues.password);
        result.current.setField('confirmPassword', validValues.confirmPassword);
    });
    await act(async () => result.current.submit());
    expect(authMock.signUp).toHaveBeenCalledWith(
        {
            email: validValues.email,
            password: validValues.password,
        },
        expect.any(AbortSignal),
    );
    expect(result.current.notice).toBe('Choose a stronger password and try again.');

    act(() => result.current.setField('email', 'another@example.com'));
    expect(result.current.notice).toBeUndefined();
});
