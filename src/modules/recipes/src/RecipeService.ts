import { generateAuthId } from '../../auth/src/authUtils';
import { RecipeError, validateRecipe } from './recipeUtils';

export class RecipeService implements recipes.Service {
    constructor(
        private readonly repository: recipes.Repository,
        private readonly photos: recipes.PhotoStorage,
    ) {}

    async list(userId: string, query: recipes.PageQuery) {
        await this.repository.seed(userId);
        return this.repository.list(userId, query);
    }

    find(userId: string, id: string) {
        return this.repository.find(userId, id);
    }

    private async discardPhoto(reference: string | null) {
        if (reference) {
            // A cleanup failure must not turn a committed recipe write into an apparent failure.
            await this.photos.remove(reference).catch(() => undefined);
        }
    }

    async save(userId: string, draft: recipes.Draft, id?: string, photo?: string | null) {
        const valid = validateRecipe(draft);
        const existing = id ? await this.repository.find(userId, id) : null;
        if (id && !existing) {
            throw new RecipeError('This recipe is no longer available.');
        }
        const recipeId = existing?.id ?? generateAuthId();
        // Undefined keeps the current photo; null explicitly removes it.
        let reference = existing?.photo ?? null;
        if (typeof photo === 'string') {
            reference = await this.photos.copy(photo);
        } else if (photo === null) {
            reference = null;
        }
        const now = Date.now();
        const recipe: recipes.Recipe = {
            ...valid,
            id: recipeId,
            userId,
            photo: reference,
            createdAt: existing?.createdAt ?? now,
            updatedAt: now,
        };
        try {
            if (existing) {
                await this.repository.update(recipe);
            } else {
                await this.repository.insert(recipe);
            }
        } catch (error) {
            if (reference !== existing?.photo) {
                await this.discardPhoto(reference);
            }
            throw error;
        }
        if (existing?.photo && existing.photo !== reference) {
            await this.discardPhoto(existing.photo);
        }
        return recipe;
    }

    async remove(userId: string, id: string) {
        const existing = await this.repository.find(userId, id);
        await this.repository.remove(userId, id);
        await this.discardPhoto(existing?.photo ?? null);
    }
}
