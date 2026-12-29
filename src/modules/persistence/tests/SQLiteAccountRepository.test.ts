import { SQLiteAccountRepository } from '../src/SQLiteAccountRepository';
import { createTestDatabase } from './sqliteTestDatabase';

const account = {
    id: 'user',
    email: 'cook@example.com',
    password: { salt: 'salt', hash: 'hash', iterations: 600000 },
};
let db: ReturnType<typeof createTestDatabase>;
beforeEach(() => {
    db = createTestDatabase();
});
afterEach(() => {
    db.close();
});

test('inserts and looks up accounts by normalized email or id using real SQLite', async () => {
    const repository = new SQLiteAccountRepository(async () => db);
    expect(await repository.findByEmail(account.email)).toBeNull();
    expect(await repository.insert(account)).toBe(true);
    expect(await repository.findById(account.id)).toEqual(account);
    expect(await repository.findByEmail('COOK@example.com')).toEqual(account);
    expect(await repository.insert({ ...account, id: 'another', email: 'COOK@example.com' })).toBe(
        false,
    );
});

test('binds input rather than interpreting email as SQL', async () => {
    const repository = new SQLiteAccountRepository(async () => db);
    await repository.insert(account);
    expect(await repository.findByEmail("' OR 1=1 --")).toBeNull();
    expect(await repository.findById('user')).toEqual(account);
});

test('sanitizes database errors and does not treat failed writes as duplicates', async () => {
    const repository = new SQLiteAccountRepository(async () => {
        throw new Error('raw key/password');
    });
    await expect(repository.findByEmail(account.email)).rejects.toThrow(
        'Could not read local accounts',
    );
    await expect(repository.insert(account)).rejects.toThrow('Could not save your local account');
});
