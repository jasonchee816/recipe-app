import { OnlineRecipeService } from '../src/OnlineRecipeService';
import { apiRecipe } from './fixtures';

function setup() {
    const get = jest.fn<Promise<unknown>, Parameters<networking.JsonClient['get']>>();
    return { get, service: new OnlineRecipeService({ get }) };
}

test('maps the documented list envelope and requests free-plan-compatible pages', async () => {
    const { get, service } = setup();
    get.mockResolvedValue({
        data: [apiRecipe],
        meta: { current_page: 1, last_page: 2, total: 11 },
        links: { next: 'https://untrusted.example/' },
    });
    const signal = new AbortController().signal;
    const page = await service.list(1, ' beef ', signal);
    expect(get).toHaveBeenCalledWith(
        '/recipes',
        { page: 1, per_page: 10, search: 'beef', sort: 'name', order: 'asc' },
        signal,
    );
    expect(page).toMatchObject({
        nextPage: 2,
        total: 11,
        items: [
            {
                id: 449,
                name: 'Beef Tostadas',
                mealType: 'main',
                prepTime: 15,
                ingredients: [{ quantity: 1 }],
            },
        ],
    });
});

test('handles empty/final pages and omitted optional metadata fields', async () => {
    const { get, service } = setup();
    get.mockResolvedValue({ data: [], meta: { current_page: 1, last_page: 1, total: 0 } });
    expect(await service.list(1, '')).toEqual({ items: [], nextPage: null, total: 0 });
    get.mockResolvedValue({
        data: { ...apiRecipe, prep_time: null, description: null, dietary_tags: null },
    });
    expect(await service.find(449)).toMatchObject({
        prepTime: null,
        description: '',
        dietaryTags: [],
    });
});

test.each([
    { data: null, meta: {} },
    { data: [apiRecipe], meta: { current_page: 2, last_page: 2, total: 2 } },
    {
        data: [{ ...apiRecipe, instructions: 'not an array' }],
        meta: { current_page: 1, last_page: 1, total: 1 },
    },
    {
        data: [{ ...apiRecipe, ingredients: [null] }],
        meta: { current_page: 1, last_page: 1, total: 1 },
    },
])('rejects malformed responses instead of crashing a screen', async response => {
    const { get, service } = setup();
    get.mockResolvedValue(response);
    await expect(service.list(1, '')).rejects.toThrow(/recipe server/);
});

test('maps single-recipe data and rejects mismatched IDs', async () => {
    const { get, service } = setup();
    get.mockResolvedValue({ data: apiRecipe });
    expect(await service.find(449)).toMatchObject({
        id: 449,
        instructions: apiRecipe.instructions,
    });
    expect(get).toHaveBeenCalledWith('/recipes/449', {}, undefined);
    await expect(service.find(450)).rejects.toThrow('wrong recipe');
    await expect(service.find(-1)).rejects.toThrow();
});
