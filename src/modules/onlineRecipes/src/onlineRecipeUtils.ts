import { NetworkError } from '../../networking/src/HttpClient';

function invalid(): never {
    throw new NetworkError('The recipe server returned an unexpected response. Please try again.');
}

export function object(value: unknown): Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : invalid();
}

export function integer(value: unknown, minimum = 0): number {
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum
        ? value
        : invalid();
}

function text(value: unknown): string {
    return typeof value === 'string' ? value : invalid();
}

function optionalNumber(value: unknown) {
    if (value === undefined || value === null) {
        return null;
    }
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : invalid();
}

function strings(value: unknown): string[] {
    return Array.isArray(value) ? value.map(text) : invalid();
}

export function parseRecipe(value: unknown): onlineRecipes.Recipe {
    const row = object(value);
    const name = text(row.name).trim();
    if (!name || !Array.isArray(row.ingredients)) {
        return invalid();
    }
    return {
        id: integer(row.id, 1),
        name,
        description: row.description == null ? '' : text(row.description),
        difficulty: row.difficulty == null ? '' : text(row.difficulty),
        mealType: row.meal_type == null ? '' : text(row.meal_type),
        cuisine: row.cuisine == null ? '' : text(row.cuisine),
        dietaryTags: row.dietary_tags == null ? [] : strings(row.dietary_tags),
        servings: optionalNumber(row.servings),
        prepTime: optionalNumber(row.prep_time),
        cookTime: optionalNumber(row.cook_time),
        calories: optionalNumber(row.calories_per_serving),
        protein: optionalNumber(row.protein),
        instructions: strings(row.instructions),
        ingredients: row.ingredients.map(entry => {
            const ingredient = object(entry);
            if (typeof ingredient.optional !== 'boolean') {
                return invalid();
            }
            return {
                id: integer(ingredient.id, 1),
                name: text(ingredient.name),
                quantity: optionalNumber(ingredient.quantity),
                unit: ingredient.unit == null ? '' : text(ingredient.unit),
                optional: ingredient.optional,
            };
        }),
    };
}

export function onlineLabel(value: string) {
    return value.replace(/_/g, ' ');
}

export function ingredientLabel(ingredient: onlineRecipes.Ingredient) {
    return [
        ingredient.quantity === null ? '' : String(ingredient.quantity),
        ingredient.unit,
        ingredient.name,
        ingredient.optional ? '(optional)' : '',
    ]
        .filter(Boolean)
        .join(' ');
}
