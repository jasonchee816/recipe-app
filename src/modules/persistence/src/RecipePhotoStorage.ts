import { Dirs, FileSystem } from 'react-native-file-access';

import { generateAuthId } from '../../auth/src/authUtils';
import { RecipeError } from '../../recipes/src/recipeUtils';
import { isBundledPhoto } from '../../recipes/src/recipePhotoReferences';

export class RecipePhotoStorage implements recipes.PhotoStorage {
    private path(reference: string) {
        if (!/^[a-f0-9]{64}\.jpg$/.test(reference)) {
            throw new RecipeError('This photo is unavailable.');
        }
        return `${Dirs.DocumentDir}/recipe-photos/${reference}`;
    }

    uri(reference: string) {
        if (isBundledPhoto(reference)) {
            return reference;
        }
        return `file://${this.path(reference)}`;
    }

    async copy(uri: string) {
        const reference = `${generateAuthId()}.jpg`;
        const target = this.path(reference);
        try {
            if (!uri.startsWith('file://') && !uri.startsWith('content://')) {
                throw new Error('Unsupported photo URI.');
            }
            await FileSystem.mkdir(`${Dirs.DocumentDir}/recipe-photos`);
            await FileSystem.cp(uri.startsWith('file://') ? decodeURI(uri.slice(7)) : uri, target);
            return reference;
        } catch {
            await FileSystem.unlink(target).catch(() => undefined);
            throw new RecipeError(
                'Could not save this photo. Check available storage and try again.',
            );
        }
    }

    async remove(reference: string) {
        if (isBundledPhoto(reference)) {
            return;
        }
        const path = this.path(reference);
        if (await FileSystem.exists(path)) {
            await FileSystem.unlink(path);
        }
    }
}
