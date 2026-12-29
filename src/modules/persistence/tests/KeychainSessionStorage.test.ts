import * as Keychain from 'react-native-keychain';

import { session } from '../../auth/tests/fixtures';
import { createKeychainSessionStorage } from '../src/KeychainSessionStorage';

const storage = createKeychainSessionStorage();

test('reads absent and valid secure sessions', async () => {
    expect(await storage.read()).toBeNull();
    const saved = session();
    jest.mocked(Keychain.getGenericPassword).mockResolvedValueOnce({
        username: 'session',
        password: JSON.stringify(saved),
        service: 'test',
        storage: 'keychain',
    });
    expect(await storage.read()).toEqual(saved);
});

test('uses device-only, unlocked Keychain storage', async () => {
    const saved = session();
    await storage.write(saved);
    expect(Keychain.setGenericPassword).toHaveBeenCalledWith('session', JSON.stringify(saved), {
        service: 'com.recipeapp.auth.session',
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    await storage.clear();
    expect(Keychain.resetGenericPassword).toHaveBeenCalledWith({
        service: 'com.recipeapp.auth.session',
    });
});

test('secure-storage failures are sanitized', async () => {
    jest.mocked(Keychain.setGenericPassword).mockRejectedValueOnce(new Error('raw secret detail'));
    await expect(storage.write(session())).rejects.toThrow('Could not securely save');
    jest.mocked(Keychain.getGenericPassword).mockRejectedValueOnce(new Error('raw secret detail'));
    await expect(storage.read()).rejects.toThrow('Secure storage is unavailable');
    jest.mocked(Keychain.resetGenericPassword).mockRejectedValueOnce(
        new Error('raw secret detail'),
    );
    await expect(storage.clear()).rejects.toThrow('Could not remove');
});

test('does not silently discard corrupted stored credentials', async () => {
    jest.mocked(Keychain.getGenericPassword).mockResolvedValueOnce({
        username: 'session',
        password: '{broken',
        service: 'test',
        storage: 'keychain',
    });
    await expect(storage.read()).rejects.toThrow('damaged');
    expect(Keychain.resetGenericPassword).not.toHaveBeenCalled();
});

test('rejects malformed local sessions without deleting saved data', async () => {
    jest.mocked(Keychain.getGenericPassword).mockResolvedValueOnce({
        username: 'session',
        password: JSON.stringify({ ...session(), sessionId: '' }),
        service: 'test',
        storage: 'keychain',
    });
    await expect(storage.read()).rejects.toThrow('damaged');
    expect(Keychain.resetGenericPassword).not.toHaveBeenCalled();
});
