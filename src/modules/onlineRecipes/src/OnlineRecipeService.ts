import { NetworkError } from '../../networking/src/HttpClient';
import { integer, object, parseRecipe } from './onlineRecipeUtils';

export class OnlineRecipeService implements onlineRecipes.Service {
    constructor(private readonly client: networking.JsonClient) {}

    async list(page: number, search: string, signal?: AbortSignal): Promise<onlineRecipes.Page> {
        integer(page, 1);
        const result = object(
            await this.client.get(
                '/recipes',
                {
                    page,
                    per_page: 10,
                    search: search.trim() || undefined,
                    sort: 'name',
                    order: 'asc',
                },
                signal,
            ),
        );
        const meta = object(result.meta);
        const current = integer(meta.current_page, 1);
        const last = integer(meta.last_page, 1);
        if (!Array.isArray(result.data) || current !== page || last < current) {
            throw new NetworkError(
                'The recipe server returned invalid pagination. Please try again.',
            );
        }
        const items = result.data.map(parseRecipe);
        return {
            items,
            // Reconstruct page requests; never send a key to a response-provided links.next URL.
            nextPage: items.length > 0 && current < last ? current + 1 : null,
            total: integer(meta.total),
        };
    }

    async find(id: number, signal?: AbortSignal) {
        integer(id, 1);
        const result = object(await this.client.get(`/recipes/${id}`, {}, signal));
        const recipe = parseRecipe(result.data);
        if (recipe.id !== id) {
            throw new NetworkError(
                'The recipe server returned the wrong recipe. Please try again.',
            );
        }
        return recipe;
    }
}
