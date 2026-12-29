import type * as SQLite from '@op-engineering/op-sqlite';
import type * as Keychain from 'react-native-keychain';
import type * as Database from '../src/EncryptedDatabase';

function setup() {
    jest.resetModules();
    const keychain = jest.requireMock('react-native-keychain') as jest.Mocked<typeof Keychain>;
    const { open } = jest.requireMock('@op-engineering/op-sqlite') as jest.Mocked<typeof SQLite>;
    keychain.getGenericPassword.mockReset().mockResolvedValue(false);
    keychain.setGenericPassword
        .mockReset()
        .mockResolvedValue({ service: 'test', storage: 'keychain' });
    const execute = jest
        .fn()
        .mockResolvedValue({ rows: [{ cipher_version: '4' }], rowsAffected: 0 });
    const close = jest.fn();
    open.mockReset().mockReturnValue({ execute, close } as unknown as SQLite.DB);
    const { getEncryptedDatabase } = require('../src/EncryptedDatabase') as typeof Database;
    return { keychain, open, execute, close, getEncryptedDatabase };
}

test('generates and securely saves an encryption key before opening SQLCipher', async () => {
    const { keychain, open, execute, getEncryptedDatabase } = setup();
    await Promise.all([getEncryptedDatabase(), getEncryptedDatabase()]);
    expect(keychain.setGenericPassword).toHaveBeenCalledWith(
        'database',
        expect.stringMatching(/^[a-f0-9]{64}$/),
        {
            service: 'com.recipeapp.database.key',
            accessible: 'WhenUnlockedThisDeviceOnly',
        },
    );
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith({
        name: 'recipeapp.sqlite',
        encryptionKey: keychain.setGenericPassword.mock.calls[0][1],
    });
    expect(keychain.setGenericPassword.mock.invocationCallOrder[0]).toBeLessThan(
        open.mock.invocationCallOrder[0],
    );
    expect(execute).toHaveBeenCalledWith('PRAGMA cipher_version');
    expect(execute).toHaveBeenCalledWith(
        expect.stringContaining('CREATE TABLE IF NOT EXISTS accounts'),
    );
});

test('reuses an existing key rather than replacing it', async () => {
    const { keychain, open, getEncryptedDatabase } = setup();
    keychain.getGenericPassword.mockResolvedValue({
        username: 'database',
        password: 'b'.repeat(64),
        service: 'test',
        storage: 'keychain',
    });
    await getEncryptedDatabase();
    expect(keychain.setGenericPassword).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledWith({ name: 'recipeapp.sqlite', encryptionKey: 'b'.repeat(64) });
});

test('locked storage does not generate a replacement key and allows retry', async () => {
    const { keychain, open, getEncryptedDatabase } = setup();
    keychain.getGenericPassword.mockRejectedValueOnce(new Error('raw secret'));
    await expect(getEncryptedDatabase()).rejects.toThrow('Local account storage is unavailable');
    expect(keychain.setGenericPassword).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    await getEncryptedDatabase();
    expect(open).toHaveBeenCalledTimes(1);
});

test('failed secure key write never opens a database', async () => {
    const { keychain, open, getEncryptedDatabase } = setup();
    keychain.setGenericPassword.mockResolvedValue(false);
    await expect(getEncryptedDatabase()).rejects.toThrow('Local account storage is unavailable');
    expect(open).not.toHaveBeenCalled();
});

test('fails closed and closes the connection if the native build lacks SQLCipher', async () => {
    const { execute, close, getEncryptedDatabase } = setup();
    execute.mockResolvedValue({ rows: [], rowsAffected: 0 });
    await expect(getEncryptedDatabase()).rejects.toThrow('Local account storage is unavailable');
    expect(close).toHaveBeenCalledTimes(1);
    expect(execute).not.toHaveBeenCalledWith(expect.stringContaining('CREATE TABLE'));
});

test('corrupted keys are not overwritten', async () => {
    const { keychain, open, getEncryptedDatabase } = setup();
    keychain.getGenericPassword.mockResolvedValue({
        username: 'database',
        password: 'broken',
        service: 'test',
        storage: 'keychain',
    });
    await expect(getEncryptedDatabase()).rejects.toThrow('Local account storage is unavailable');
    expect(keychain.setGenericPassword).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
});
