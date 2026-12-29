import * as Keychain from 'react-native-keychain';

import { AuthError, isAuthSession } from '../../auth/src/authUtils';

const options = { service: 'com.recipeapp.auth.session' };

export function createKeychainSessionStorage(): auth.SessionStorage {
    return {
        async read() {
            try {
                const credentials = await Keychain.getGenericPassword(options);
                if (!credentials) {
                    return null;
                }
                let value: unknown;
                try {
                    value = JSON.parse(credentials.password);
                } catch {
                    throw new AuthError(
                        'Saved sign-in details are damaged. Please sign out and sign in again.',
                    );
                }
                if (!isAuthSession(value)) {
                    throw new AuthError(
                        'Saved sign-in details are damaged. Please sign out and sign in again.',
                    );
                }
                return value;
            } catch (error) {
                if (error instanceof AuthError) {
                    throw error;
                }
                throw new AuthError(
                    'Secure storage is unavailable. Unlock your device and try again.',
                );
            }
        },
        async write(session) {
            try {
                const result = await Keychain.setGenericPassword(
                    'session',
                    JSON.stringify(session),
                    {
                        ...options,
                        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
                    },
                );
                if (!result) {
                    throw new Error();
                }
            } catch {
                throw new AuthError(
                    'Could not securely save your session. Please try signing in again.',
                );
            }
        },
        async clear() {
            try {
                await Keychain.resetGenericPassword(options);
            } catch {
                throw new AuthError(
                    'Could not remove your saved session. Unlock your device and try again.',
                );
            }
        },
    };
}
