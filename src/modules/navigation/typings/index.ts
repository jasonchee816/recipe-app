export {};

declare global {
    namespace navigation {
        type RootStackParamList = {
            Recipes: undefined;
            RecipeDetail: { id: string };
            RecipeForm: { id?: string };
            Login: undefined;
            SignUp: undefined;
        };
    }
}
