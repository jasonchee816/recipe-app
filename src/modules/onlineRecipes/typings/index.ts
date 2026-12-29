export {};

declare global {
    namespace onlineRecipes {
        interface Ingredient {
            id: number;
            name: string;
            quantity: number | null;
            unit: string;
            optional: boolean;
        }

        interface Recipe {
            id: number;
            name: string;
            description: string;
            difficulty: string;
            mealType: string;
            cuisine: string;
            dietaryTags: string[];
            servings: number | null;
            prepTime: number | null;
            cookTime: number | null;
            calories: number | null;
            protein: number | null;
            instructions: string[];
            ingredients: Ingredient[];
        }

        interface Page {
            items: Recipe[];
            nextPage: number | null;
            total: number;
        }

        interface Service {
            list(page: number, search: string, signal?: AbortSignal): Promise<Page>;
            find(id: number, signal?: AbortSignal): Promise<Recipe>;
        }
    }
}
