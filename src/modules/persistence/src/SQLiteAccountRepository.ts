import type { DB } from '@op-engineering/op-sqlite';

import { AuthError } from '../../auth/src/authUtils';
import { getEncryptedDatabase } from './EncryptedDatabase';

function accountFromRow(row: Record<string, unknown> | undefined): auth.LocalAccount | null {
    if (!row) {
        return null;
    }
    if (
        typeof row.id !== 'string' ||
        typeof row.email !== 'string' ||
        typeof row.password_salt !== 'string' ||
        typeof row.password_hash !== 'string' ||
        typeof row.password_iterations !== 'number'
    ) {
        throw new AuthError('Local account data is damaged.');
    }
    return {
        id: row.id,
        email: row.email,
        password: {
            salt: row.password_salt,
            hash: row.password_hash,
            iterations: row.password_iterations,
        },
    };
}

export class SQLiteAccountRepository implements auth.AccountRepository {
    constructor(private readonly database: () => Promise<DB> = getEncryptedDatabase) {}

    private async find(column: 'email' | 'id', value: string) {
        try {
            const db = await this.database();
            // Only internal column constants are interpolated; user input is always bound.
            const result = await db.execute(`SELECT * FROM accounts WHERE ${column} = ? LIMIT 1`, [
                value,
            ]);
            return accountFromRow(result.rows[0]);
        } catch {
            throw new AuthError('Could not read local accounts. Unlock your device and try again.');
        }
    }

    findByEmail(email: string) {
        return this.find('email', email);
    }

    findById(id: string) {
        return this.find('id', id);
    }

    async insert(account: auth.LocalAccount) {
        try {
            const db = await this.database();
            const result = await db.execute(
                `INSERT INTO accounts
                (id, email, password_salt, password_hash, password_iterations, created_at)
                VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING`,
                [
                    account.id,
                    account.email,
                    account.password.salt,
                    account.password.hash,
                    account.password.iterations,
                    Date.now(),
                ],
            );
            return result.rowsAffected === 1;
        } catch {
            throw new AuthError('Could not save your local account. Please try again.');
        }
    }
}
