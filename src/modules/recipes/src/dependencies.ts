import { RecipePhotoStorage } from '../../persistence/src/RecipePhotoStorage';
import { SQLiteRecipeRepository } from '../../persistence/src/SQLiteRecipeRepository';
import { RecipeService } from './RecipeService';

export const recipePhotos = new RecipePhotoStorage();
export const recipeService = new RecipeService(new SQLiteRecipeRepository(), recipePhotos);
