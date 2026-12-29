import type { DB } from '@op-engineering/op-sqlite';
import { accountSchema } from '../src/accountSchema';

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
    sqlite.exec(accountSchema);
    return {
        async execute(sql: string, params: unknown[] = []) {
            const statement = sqlite.prepare(sql);
            if (sql.trim().toUpperCase().startsWith('SELECT')) {
                return { rows: statement.all(...params), rowsAffected: 0 };
            }
            return { rows: [], rowsAffected: statement.run(...params).changes };
        },
        close: () => sqlite.close(),
    } as unknown as DB;
}
