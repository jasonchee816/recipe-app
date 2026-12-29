import { sampleRecipes } from '../data/sampleRecipes';
import { recipeTypes, validateRecipe } from '../src/recipeUtils';

test('bundled examples cover meal types and leave Drinks empty for testing', () => {
    expect(recipeTypes).toContainEqual({ id: 'drinks', label: 'Drinks' });
    expect(sampleRecipes.some(recipe => recipe.typeId === 'drinks')).toBe(false);
    for (const type of recipeTypes.filter(item => item.id !== 'drinks')) {
        const sample = sampleRecipes.find(recipe => recipe.typeId === type.id);
        expect(sample).toBeDefined();
        expect(validateRecipe(sample!)).toEqual(sample);
    }
});

test.each([
    { title: '' },
    { title: 'x'.repeat(121) },
    { description: 'x'.repeat(2001) },
    { typeId: 'unknown' },
    { ingredients: [' '] },
    { steps: [] },
    { ingredients: Array(101).fill('ingredient') },
    { steps: ['x'.repeat(2001)] },
])('rejects invalid drafts: %j', override => {
    expect(() => validateRecipe({ ...sampleRecipes[0], ...override })).toThrow();
});
