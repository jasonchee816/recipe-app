import type { DB } from '@op-engineering/op-sqlite';
import { accountSchema } from '../src/accountSchema';
import { recipeSchema } from '../src/recipeSchema';

/** Real SQLite for SQL/flow tests; does not claim to verify native SQLCipher. */
export function createTestDatabase(): DB {
    const { DatabaseSync } = require('node:sqlite') as {
        DatabaseSync: new (name: string) => {
            exec(sql: string): void;
            prepare(sql: string): {
                all(...params: unknown[]): Record<string, unknown>[];
                run(...params: unknown[]): { changes: number };
            };
            close(): void;
        };
    };
    const sqlite = new DatabaseSync(':memory:');
    sqlite.exec('PRAGMA foreign_keys = ON');
    sqlite.exec(accountSchema);
    recipeSchema.forEach(statement => sqlite.exec(statement));
    const execute = async (sql: string, params: unknown[] = []) => {
        const statement = sqlite.prepare(sql);
        if (sql.trim().toUpperCase().startsWith('SELECT')) {
            return { rows: statement.all(...params), rowsAffected: 0 };
        }
        return { rows: [], rowsAffected: statement.run(...params).changes };
    };
    let queue = Promise.resolve();
    return {
        execute,
        transaction(callback: (tx: { execute: typeof execute }) => Promise<void>) {
            const work = queue.then(async () => {
                sqlite.exec('BEGIN');
                try {
                    await callback({ execute });
                    sqlite.exec('COMMIT');
                } catch (error) {
                    sqlite.exec('ROLLBACK');
                    throw error;
                }
            });
            queue = work.catch(() => undefined);
            return work;
        },
        close: () => sqlite.close(),
    } as unknown as DB;
}
