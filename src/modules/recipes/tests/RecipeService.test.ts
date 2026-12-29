import { RecipeService } from '../src/RecipeService';
import { sampleRecipes } from '../data/sampleRecipes';

const original: recipes.Recipe = {
    ...sampleRecipes[0],
    id: 'recipe',
    userId: 'alice',
    createdAt: 1,
    updatedAt: 1,
    photo: 'old.jpg',
};

function setup() {
    const repository = {
        seed: jest.fn().mockResolvedValue(undefined),
        list: jest.fn().mockResolvedValue({ items: [], nextCursor: null }),
        find: jest.fn().mockResolvedValue(original),
        insert: jest.fn().mockResolvedValue(undefined),
        update: jest.fn().mockResolvedValue(undefined),
        remove: jest.fn().mockResolvedValue(undefined),
    };
    const photos = {
        copy: jest.fn().mockResolvedValue('new.jpg'),
        remove: jest.fn().mockResolvedValue(undefined),
        uri: jest.fn(),
    };
    return { repository, photos, service: new RecipeService(repository, photos) };
}

test('validates before copying photos or writing and trims recipe content', async () => {
    const { service, repository, photos } = setup();
    await expect(
        service.save('alice', { ...sampleRecipes[0], title: ' ' }, undefined, 'file://photo.jpg'),
    ).rejects.toThrow('recipe name');
    expect(photos.copy).not.toHaveBeenCalled();
    expect(repository.insert).not.toHaveBeenCalled();
    const saved = await service.save('alice', { ...sampleRecipes[0], title: '  My pancakes  ' });
    expect(saved).toMatchObject({ title: 'My pancakes', userId: 'alice', photo: null });
    expect(repository.insert).toHaveBeenCalledWith(saved);
});

test('copies replacement before updating SQLite, then removes the old photo', async () => {
    const { service, repository, photos } = setup();
    const saved = await service.save('alice', sampleRecipes[1], original.id, 'file://new.jpg');
    expect(saved).toMatchObject({
        id: original.id,
        userId: 'alice',
        photo: 'new.jpg',
        createdAt: 1,
    });
    expect(photos.copy.mock.invocationCallOrder[0]).toBeLessThan(
        repository.update.mock.invocationCallOrder[0],
    );
    expect(repository.update.mock.invocationCallOrder[0]).toBeLessThan(
        photos.remove.mock.invocationCallOrder[0],
    );
    expect(photos.remove).toHaveBeenCalledWith('old.jpg');
});

test('failed database save removes only the newly copied photo', async () => {
    const { service, repository, photos } = setup();
    repository.update.mockRejectedValue(new Error('disk full'));
    await expect(
        service.save('alice', sampleRecipes[0], original.id, 'file://new.jpg'),
    ).rejects.toThrow();
    expect(photos.remove.mock.calls).toEqual([['new.jpg']]);
});

test('unchanged photos are preserved and explicit removal deletes only after commit', async () => {
    const { service, photos } = setup();
    expect((await service.save('alice', sampleRecipes[0], original.id)).photo).toBe('old.jpg');
    expect(photos.copy).not.toHaveBeenCalled();
    expect(photos.remove).not.toHaveBeenCalled();
    expect((await service.save('alice', sampleRecipes[0], original.id, null)).photo).toBeNull();
    expect(photos.remove).toHaveBeenCalledWith('old.jpg');
});

test('never copies or updates a missing or inaccessible recipe', async () => {
    const { service, repository, photos } = setup();
    repository.find.mockResolvedValue(null);
    await expect(
        service.save('bob', sampleRecipes[0], original.id, 'file://new.jpg'),
    ).rejects.toThrow('no longer available');
    expect(repository.find).toHaveBeenCalledWith('bob', original.id);
    expect(photos.copy).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
});

test('delete commits first, and photo cleanup failures do not misreport a committed mutation', async () => {
    const { service, repository, photos } = setup();
    photos.remove.mockRejectedValue(new Error('busy file'));
    await expect(service.remove('alice', original.id)).resolves.toBeUndefined();
    expect(repository.remove.mock.invocationCallOrder[0]).toBeLessThan(
        photos.remove.mock.invocationCallOrder[0],
    );
    await expect(service.save('alice', sampleRecipes[0], original.id, null)).resolves.toMatchObject(
        { photo: null },
    );
});
