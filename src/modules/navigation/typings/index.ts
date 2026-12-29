export {};

declare global {
    namespace navigation {
        type RootStackParamList = {
            Recipes: undefined;
            OnlineRecipes: undefined;
            OnlineRecipeDetail: { id: number };
            RecipeDetail: { id: string };
            RecipeForm: { id?: string };
            Login: undefined;
            SignUp: undefined;
        };
    }
}
