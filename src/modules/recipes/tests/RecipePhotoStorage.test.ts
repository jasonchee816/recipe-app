import { FileSystem } from 'react-native-file-access';

import { RecipePhotoStorage } from '../../persistence/src/RecipePhotoStorage';
import { bundledPhotoReferences } from '../src/recipePhotoReferences';

beforeEach(() => {
    jest.mocked(FileSystem.cp).mockReset().mockResolvedValue(undefined);
    jest.mocked(FileSystem.mkdir).mockReset().mockResolvedValue('/app/documents/recipe-photos');
    jest.mocked(FileSystem.unlink).mockReset().mockResolvedValue(undefined);
    jest.mocked(FileSystem.exists).mockReset().mockResolvedValue(true);
});

test('resolves bundled references without filesystem access and never deletes shared assets', async () => {
    const photos = new RecipePhotoStorage();
    for (const reference of bundledPhotoReferences) {
        expect(photos.uri(reference)).toBe(reference);
        await photos.remove(reference);
    }
    expect(FileSystem.exists).not.toHaveBeenCalled();
    expect(FileSystem.unlink).not.toHaveBeenCalled();
    expect(() => photos.uri('bundled:unknown')).toThrow('unavailable');
    await expect(photos.remove('bundled:../../secret')).rejects.toThrow('unavailable');
});

test('copies temporary photos into private persistent storage and stores relative references', async () => {
    const photos = new RecipePhotoStorage();
    const reference = await photos.copy('file:///cache/my%20photo.jpg');
    expect(reference).toMatch(/^[a-f0-9]{64}\.jpg$/);
    expect(FileSystem.cp).toHaveBeenCalledWith(
        '/cache/my photo.jpg',
        `/app/documents/recipe-photos/${reference}`,
    );
    expect(photos.uri(reference)).toBe(`file:///app/documents/recipe-photos/${reference}`);
    await photos.remove(reference);
    expect(FileSystem.unlink).toHaveBeenCalledWith(`/app/documents/recipe-photos/${reference}`);
});

test('supports Android content URIs and rejects path traversal or network URIs', async () => {
    const photos = new RecipePhotoStorage();
    await photos.copy('content://picker/photo/1');
    expect(FileSystem.cp).toHaveBeenCalledWith('content://picker/photo/1', expect.any(String));
    expect(() => photos.uri('../../secret')).toThrow('unavailable');
    await expect(photos.remove('../../secret')).rejects.toThrow('unavailable');
    await expect(photos.copy('https://example.com/photo.jpg')).rejects.toThrow('Could not save');
});

test('cleans partially copied files and sanitizes filesystem errors', async () => {
    jest.mocked(FileSystem.cp).mockRejectedValue(new Error('private native details'));
    await expect(new RecipePhotoStorage().copy('file:///cache/a.jpg')).rejects.toThrow(
        'Could not save this photo',
    );
    expect(FileSystem.unlink).toHaveBeenCalled();
});
