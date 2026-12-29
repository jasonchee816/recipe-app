import type { DB } from '@op-engineering/op-sqlite';

import { SQLiteRecipeRepository } from '../../persistence/src/SQLiteRecipeRepository';
import { createTestDatabase } from '../../persistence/tests/sqliteTestDatabase';
import { sampleRecipes } from '../data/sampleRecipes';

let db: DB;
let repository: SQLiteRecipeRepository;

beforeEach(async () => {
    db = createTestDatabase();
    repository = new SQLiteRecipeRepository(async () => db);
    for (const id of ['alice', 'bob']) {
        await db.execute(
            `INSERT INTO accounts (id, email, password_salt, password_hash, password_iterations, created_at)
            VALUES (?, ?, 'salt', 'hash', 600000, 0)`,
            [id, `${id}@example.com`],
        );
    }
});

afterEach(() => db.close());

function recipe(id: string, userId = 'alice', createdAt = 100): recipes.Recipe {
    return { ...sampleRecipes[0], id, userId, createdAt, updatedAt: createdAt, photo: null };
}

test('seeds each user once, including concurrent loads, and never recreates deleted samples', async () => {
    await Promise.all([repository.seed('alice'), repository.seed('alice')]);
    const first = await repository.list('alice', {});
    expect(first.items).toHaveLength(sampleRecipes.length);
    expect(first.items.map(item => item.photo)).toEqual(sampleRecipes.map(item => item.photo));
    expect((await repository.list('bob', {})).items).toEqual([]);
    for (const item of first.items) {
        await repository.remove('alice', item.id);
    }
    await repository.seed('alice');
    expect((await repository.list('alice', {})).items).toEqual([]);
    await repository.seed('bob');
    expect((await repository.list('bob', {})).items).toHaveLength(sampleRecipes.length);
});

test('persists every editable field and restricts read, update, and delete by owner', async () => {
    const original = recipe('recipe-a');
    await repository.insert(original);
    expect(await repository.find('alice', original.id)).toEqual(original);
    expect(await repository.find('bob', original.id)).toBeNull();
    await repository.remove('bob', original.id);
    await expect(repository.update({ ...original, userId: 'bob' })).rejects.toThrow(
        'Could not update',
    );
    const updated = {
        ...original,
        title: "Chef's soup",
        description: 'New description',
        typeId: 'dinner',
        ingredients: ['1 cup lentils', '2 cups water'],
        steps: ['Rinse.', 'Simmer.'],
        photo: `${'a'.repeat(64)}.jpg`,
        updatedAt: 200,
    };
    await repository.update(updated);
    expect(await repository.find('alice', original.id)).toEqual(updated);
    await repository.remove('alice', original.id);
    expect(await repository.find('alice', original.id)).toBeNull();
});

test('paginates with deterministic ties and no duplicates when a new recipe is added', async () => {
    for (const id of ['a', 'b', 'c', 'd', 'e']) {
        await repository.insert(recipe(id));
    }
    const first = await repository.list('alice', { limit: 2 });
    expect(first.items.map(item => item.id)).toEqual(['e', 'd']);
    await repository.insert(recipe('new', 'alice', 200));
    const second = await repository.list('alice', { limit: 2, cursor: first.nextCursor });
    expect(second.items.map(item => item.id)).toEqual(['c', 'b']);
    const third = await repository.list('alice', { limit: 2, cursor: second.nextCursor });
    expect(third.items.map(item => item.id)).toEqual(['a']);
    expect(third.nextCursor).toBeNull();
});

test('filters and pagination stay user-scoped, and bound values cannot alter SQL', async () => {
    await repository.seed('alice');
    await repository.seed('bob');
    const filtered = await repository.list('alice', { typeId: 'dinner', limit: 1 });
    expect(filtered.items).toHaveLength(1);
    expect(filtered.items[0]).toMatchObject({ userId: 'alice', typeId: 'dinner' });
    expect((await repository.list('alice', { typeId: "' OR 1=1 --" })).items).toEqual([]);
    expect(await repository.find('alice', "' OR 1=1 --")).toBeNull();
});

test('reopening a repository sees saved recipes', async () => {
    const saved = recipe('persistent');
    await repository.insert(saved);
    const reopened = new SQLiteRecipeRepository(async () => db);
    expect(await reopened.find('alice', saved.id)).toEqual(saved);
});

test('failed seeding rolls back both samples and completion marker', async () => {
    await db.execute(`CREATE TRIGGER fail_seed BEFORE INSERT ON recipes WHEN NEW.type_id = 'dinner'
        BEGIN SELECT RAISE(ABORT, 'simulated failure'); END`);
    await expect(repository.seed('alice')).rejects.toThrow('Could not prepare');
    expect((await repository.list('alice', {})).items).toEqual([]);
    await db.execute('DROP TRIGGER fail_seed');
    await repository.seed('alice');
    expect((await repository.list('alice', {})).items).toHaveLength(sampleRecipes.length);
});

test('adds photos only to untouched existing samples and never reapplies the upgrade', async () => {
    await db.execute('INSERT INTO recipe_seeds (user_id) VALUES (?)', ['alice']);
    for (const [index, draft] of sampleRecipes.entries()) {
        await repository.insert({
            ...draft,
            id: `sample-alice-${index}`,
            userId: 'alice',
            photo: null,
            createdAt: 100,
            updatedAt: 100,
        });
    }
    await db.execute('UPDATE recipes SET title = ? WHERE id = ?', ['My salad', 'sample-alice-1']);
    await db.execute('UPDATE recipes SET updated_at = 200 WHERE id = ?', ['sample-alice-2']);
    await repository.remove('alice', 'sample-alice-3');
    const personalPhoto = `${'a'.repeat(64)}.jpg`;
    await db.execute('UPDATE recipes SET photo = ? WHERE id = ?', [
        personalPhoto,
        'sample-alice-4',
    ]);

    await Promise.all([repository.seed('alice'), repository.seed('alice')]);
    expect(await repository.find('alice', 'sample-alice-0')).toMatchObject({
        photo: sampleRecipes[0].photo,
        createdAt: 100,
        updatedAt: 100,
    });
    expect(await repository.find('alice', 'sample-alice-1')).toMatchObject({
        title: 'My salad',
        photo: null,
    });
    expect(await repository.find('alice', 'sample-alice-2')).toMatchObject({ photo: null });
    expect(await repository.find('alice', 'sample-alice-3')).toBeNull();
    expect(await repository.find('alice', 'sample-alice-4')).toMatchObject({
        photo: personalPhoto,
    });
    expect((await repository.list('bob', {})).items).toEqual([]);

    await db.execute('UPDATE recipes SET photo = NULL WHERE id = ?', ['sample-alice-0']);
    await repository.seed('alice');
    expect(await repository.find('alice', 'sample-alice-0')).toMatchObject({ photo: null });
});

test('photo upgrade failure rolls back all changes and can be retried', async () => {
    await repository.seed('alice');
    await db.execute('DELETE FROM recipe_sample_photos WHERE user_id = ?', ['alice']);
    await db.execute('UPDATE recipes SET photo = NULL WHERE user_id = ?', ['alice']);
    await db.execute(`CREATE TRIGGER fail_photo BEFORE UPDATE ON recipes WHEN NEW.type_id = 'dinner'
        BEGIN SELECT RAISE(ABORT, 'simulated failure'); END`);
    await expect(repository.seed('alice')).rejects.toThrow('Could not prepare');
    expect((await repository.list('alice', {})).items.every(item => item.photo === null)).toBe(
        true,
    );
    await db.execute('DROP TRIGGER fail_photo');
    await repository.seed('alice');
    expect((await repository.list('alice', {})).items.map(item => item.photo)).toEqual(
        sampleRecipes.map(item => item.photo),
    );
});
