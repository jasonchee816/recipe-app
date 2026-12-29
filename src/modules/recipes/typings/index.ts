export {};

declare global {
    namespace recipes {
        interface RecipeType {
            id: string;
            label: string;
        }

        interface Draft {
            title: string;
            description: string;
            typeId: string;
            ingredients: string[];
            steps: string[];
        }

        interface Recipe extends Draft {
            id: string;
            userId: string;
            photo: string | null;
            createdAt: number;
            updatedAt: number;
        }

        interface Cursor {
            createdAt: number;
            id: string;
        }

        interface Page {
            items: Recipe[];
            nextCursor: Cursor | null;
        }

        interface PageQuery {
            typeId?: string;
            cursor?: Cursor | null;
            limit?: number;
        }

        interface Repository {
            seed(userId: string): Promise<void>;
            list(userId: string, query: PageQuery): Promise<Page>;
            find(userId: string, id: string): Promise<Recipe | null>;
            insert(recipe: Recipe): Promise<void>;
            update(recipe: Recipe): Promise<void>;
            remove(userId: string, id: string): Promise<void>;
        }

        interface PhotoStorage {
            copy(uri: string): Promise<string>;
            remove(reference: string): Promise<void>;
            uri(reference: string): string;
        }

        interface Service {
            list(userId: string, query: PageQuery): Promise<Page>;
            find(userId: string, id: string): Promise<Recipe | null>;
            save(userId: string, draft: Draft, id?: string, photo?: string | null): Promise<Recipe>;
            remove(userId: string, id: string): Promise<void>;
        }
    }
}
