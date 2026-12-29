import bundledTypes from '../data/recipetypes.json';

export const recipeTypes: recipes.RecipeType[] = bundledTypes;

export class RecipeError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'RecipeError';
    }
}

export function recipeErrorMessage(error: unknown) {
    return error instanceof RecipeError
        ? error.message
        : 'Could not load your recipes. Please try again.';
}

export function validateRecipe(draft: recipes.Draft): recipes.Draft {
    const result = {
        ...draft,
        title: draft.title.trim(),
        description: draft.description.trim(),
        ingredients: draft.ingredients.map(item => item.trim()).filter(Boolean),
        steps: draft.steps.map(item => item.trim()).filter(Boolean),
    };
    if (!result.title || result.title.length > 120) {
        throw new RecipeError('Enter a recipe name of up to 120 characters.');
    }
    if (result.description.length > 2000) {
        throw new RecipeError('Keep the description within 2,000 characters.');
    }
    if (!recipeTypes.some(type => type.id === result.typeId)) {
        throw new RecipeError('Choose a recipe type.');
    }
    if (!result.ingredients.length || !result.steps.length) {
        throw new RecipeError('Add at least one ingredient and one cooking step.');
    }
    if (
        result.ingredients.length > 100 ||
        result.steps.length > 100 ||
        [...result.ingredients, ...result.steps].some(item => item.length > 2000)
    ) {
        throw new RecipeError(
            'Use up to 100 ingredients and steps, with up to 2,000 characters each.',
        );
    }
    return result;
}

export function recipeTypeLabel(id: string) {
    return recipeTypes.find(type => type.id === id)?.label ?? id;
}
