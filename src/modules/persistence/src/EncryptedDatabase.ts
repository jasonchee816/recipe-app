import { open, type DB } from '@op-engineering/op-sqlite';
import * as Keychain from 'react-native-keychain';

import { AuthError, generateAuthId } from '../../auth/src/authUtils';
import { accountSchema } from './accountSchema';
import { recipeSchema } from './recipeSchema';

const keyOptions = { service: 'com.recipeapp.database.key' };

/** One encrypted connection for the app process; shared by repositories, not owned by screens. */
let database: Promise<DB> | undefined;

async function openDatabase(): Promise<DB> {
    let connection: DB | undefined;
    try {
        const saved = await Keychain.getGenericPassword(keyOptions);
        let encryptionKey: string;
        if (saved) {
            if (!/^[a-f0-9]{64}$/.test(saved.password)) {
                throw new Error('Invalid database key.');
            }
            encryptionKey = saved.password;
        } else {
            encryptionKey = generateAuthId();
            const result = await Keychain.setGenericPassword('database', encryptionKey, {
                ...keyOptions,
                accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
            });
            if (!result) {
                throw new Error('Could not store database key.');
            }
        }
        connection = open({ name: 'recipeapp.sqlite', encryptionKey });
        const cipher = await connection.execute('PRAGMA cipher_version');
        if (!cipher.rows.length) {
            throw new Error('SQLCipher is required. Rebuild the native app.');
        }
        await connection.execute('PRAGMA foreign_keys = ON');
        await connection.execute('PRAGMA busy_timeout = 5000');
        await connection.execute(accountSchema);
        for (const statement of recipeSchema) {
            await connection.execute(statement);
        }
        return connection;
    } catch {
        connection?.close();
        throw new AuthError(
            'Local account storage is unavailable. Unlock your device and try again.',
        );
    }
}

export function getEncryptedDatabase(): Promise<DB> {
    database ??= openDatabase().catch(error => {
        database = undefined;
        throw error;
    });
    return database;
}
