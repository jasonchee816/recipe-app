import type { DB } from '@op-engineering/op-sqlite';

import { sampleRecipes } from '../../recipes/data/sampleRecipes';
import { RecipeError } from '../../recipes/src/recipeUtils';
import { isRecipePhoto } from '../../recipes/src/recipePhotoReferences';
import { getEncryptedDatabase } from './EncryptedDatabase';

const insertSQL = `INSERT INTO recipes
    (id, user_id, title, description, type_id, ingredients, steps, photo, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

function parameters(recipe: recipes.Recipe) {
    return [
        recipe.id,
        recipe.userId,
        recipe.title,
        recipe.description,
        recipe.typeId,
        JSON.stringify(recipe.ingredients),
        JSON.stringify(recipe.steps),
        recipe.photo,
        recipe.createdAt,
        recipe.updatedAt,
    ];
}

function strings(value: unknown): string[] {
    if (typeof value !== 'string') {
        throw new Error('Invalid recipe.');
    }
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed) || !parsed.every(item => typeof item === 'string')) {
        throw new Error('Invalid recipe.');
    }
    return parsed;
}

function fromRow(row: Record<string, unknown>): recipes.Recipe {
    if (
        typeof row.id !== 'string' ||
        typeof row.user_id !== 'string' ||
        typeof row.title !== 'string' ||
        typeof row.description !== 'string' ||
        typeof row.type_id !== 'string' ||
        typeof row.created_at !== 'number' ||
        typeof row.updated_at !== 'number' ||
        (row.photo !== null && (typeof row.photo !== 'string' || !isRecipePhoto(row.photo)))
    ) {
        throw new Error('Invalid recipe.');
    }
    return {
        id: row.id,
        userId: row.user_id,
        title: row.title,
        description: row.description,
        typeId: row.type_id,
        ingredients: strings(row.ingredients),
        steps: strings(row.steps),
        photo: row.photo,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export class SQLiteRecipeRepository implements recipes.Repository {
    constructor(private readonly database: () => Promise<DB> = getEncryptedDatabase) {}

    async seed(userId: string) {
        try {
            const db = await this.database();
            await db.transaction(async tx => {
                const saved = await tx.execute(
                    'SELECT user_id FROM recipe_seeds WHERE user_id = ?',
                    [userId],
                );
                if (!saved.rows.length) {
                    const now = Date.now();
                    for (const [index, draft] of sampleRecipes.entries()) {
                        await tx.execute(
                            insertSQL,
                            parameters({
                                ...draft,
                                id: `sample-${userId}-${index}`,
                                userId,
                                createdAt: now - index,
                                updatedAt: now - index,
                            }),
                        );
                    }
                    await tx.execute('INSERT INTO recipe_seeds (user_id) VALUES (?)', [userId]);
                }
                const photos = await tx.execute(
                    'SELECT user_id FROM recipe_sample_photos WHERE user_id = ?',
                    [userId],
                );
                if (!photos.rows.length) {
                    // Upgrade only untouched original samples; never recreate deleted recipes.
                    for (const [index, draft] of sampleRecipes.entries()) {
                        await tx.execute(
                            `UPDATE recipes SET photo = ? WHERE user_id = ? AND id = ?
                            AND photo IS NULL AND updated_at = created_at
                            AND title = ? AND description = ? AND type_id = ?
                            AND ingredients = ? AND steps = ?`,
                            [
                                draft.photo,
                                userId,
                                `sample-${userId}-${index}`,
                                draft.title,
                                draft.description,
                                draft.typeId,
                                JSON.stringify(draft.ingredients),
                                JSON.stringify(draft.steps),
                            ],
                        );
                    }
                    await tx.execute('INSERT INTO recipe_sample_photos (user_id) VALUES (?)', [
                        userId,
                    ]);
                }
            });
        } catch {
            throw new RecipeError('Could not prepare your recipe collection. Please try again.');
        }
    }

    async list(userId: string, query: recipes.PageQuery): Promise<recipes.Page> {
        try {
            const db = await this.database();
            const limit = Math.max(1, Math.min(50, Math.trunc(query.limit || 12)));
            const params: (string | number)[] = [userId];
            let where = 'user_id = ?';
            if (query.typeId) {
                where += ' AND type_id = ?';
                params.push(query.typeId);
            }
            if (query.cursor) {
                where += ' AND (created_at < ? OR (created_at = ? AND id < ?))';
                params.push(query.cursor.createdAt, query.cursor.createdAt, query.cursor.id);
            }
            params.push(limit + 1);
            const result = await db.execute(
                `SELECT * FROM recipes WHERE ${where} ORDER BY created_at DESC, id DESC LIMIT ?`,
                params,
            );
            const items = result.rows.slice(0, limit).map(fromRow);
            const last = items[items.length - 1];
            return {
                items,
                nextCursor:
                    result.rows.length > limit && last
                        ? { createdAt: last.createdAt, id: last.id }
                        : null,
            };
        } catch {
            throw new RecipeError('Could not load your recipes. Please try again.');
        }
    }

    async find(userId: string, id: string) {
        try {
            const db = await this.database();
            const result = await db.execute('SELECT * FROM recipes WHERE user_id = ? AND id = ?', [
                userId,
                id,
            ]);
            return result.rows[0] ? fromRow(result.rows[0]) : null;
        } catch {
            throw new RecipeError('Could not read this recipe. Please try again.');
        }
    }

    async insert(recipe: recipes.Recipe) {
        try {
            const db = await this.database();
            await db.execute(insertSQL, parameters(recipe));
        } catch {
            throw new RecipeError('Could not save your recipe. Please try again.');
        }
    }

    async update(recipe: recipes.Recipe) {
        try {
            const db = await this.database();
            const result = await db.execute(
                `UPDATE recipes SET title = ?, description = ?, type_id = ?,
                ingredients = ?, steps = ?, photo = ?, updated_at = ? WHERE user_id = ? AND id = ?`,
                [
                    recipe.title,
                    recipe.description,
                    recipe.typeId,
                    JSON.stringify(recipe.ingredients),
                    JSON.stringify(recipe.steps),
                    recipe.photo,
                    recipe.updatedAt,
                    recipe.userId,
                    recipe.id,
                ],
            );
            if (!result.rowsAffected) {
                throw new Error('Missing recipe.');
            }
        } catch {
            throw new RecipeError('Could not update your recipe. It may have been deleted.');
        }
    }

    async remove(userId: string, id: string) {
        try {
            const db = await this.database();
            await db.execute('DELETE FROM recipes WHERE user_id = ? AND id = ?', [userId, id]);
        } catch {
            throw new RecipeError('Could not delete your recipe. Please try again.');
        }
    }
}
