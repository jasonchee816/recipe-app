import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '../../../components/AppText/AppText';
import { Button } from '../../../components/Button/Button';
import { Screen } from '../../../components/Screen/Screen';
import { spacing } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme/useAppTheme';
import { ingredientLabel, onlineLabel } from '../src/onlineRecipeUtils';
import { useOnlineRecipe } from '../src/useOnlineRecipe';

export function OnlineRecipeDetailScreen({
    route,
}: NativeStackScreenProps<navigation.RootStackParamList, 'OnlineRecipeDetail'>) {
    const { colors } = useAppTheme();
    const { recipe, error, loading, retry } = useOnlineRecipe(route.params.id);
    return (
        <Screen>
            <View style={styles.content}>
                {loading && (
                    <ActivityIndicator
                        accessibilityLabel='Loading online recipe'
                        color={colors.primary}
                    />
                )}
                {error && (
                    <>
                        <AppText tone='negative' accessibilityRole='alert'>
                            {error}
                        </AppText>
                        <Button label='Try again' onPress={retry} />
                    </>
                )}
                {recipe && (
                    <>
                        <AppText variant='caption' tone='primary'>
                            RecipeAPI.io · Online recipe
                        </AppText>
                        <AppText variant='heading'>{recipe.name}</AppText>
                        {Boolean(recipe.description) && <AppText>{recipe.description}</AppText>}
                        <AppText tone='muted'>
                            {[
                                recipe.cuisine,
                                recipe.mealType,
                                recipe.difficulty,
                                ...recipe.dietaryTags,
                            ]
                                .filter(Boolean)
                                .map(onlineLabel)
                                .join(' · ')}
                        </AppText>
                        {recipe.servings !== null && <AppText>Servings: {recipe.servings}</AppText>}
                        {recipe.prepTime !== null && (
                            <AppText>Preparation: {recipe.prepTime} min</AppText>
                        )}
                        {recipe.cookTime !== null && (
                            <AppText>Cooking: {recipe.cookTime} min</AppText>
                        )}
                        {recipe.calories !== null && (
                            <AppText>Calories per serving: {recipe.calories} kcal</AppText>
                        )}
                        {recipe.protein !== null && (
                            <AppText>Protein per serving: {recipe.protein} g</AppText>
                        )}
                        <AppText variant='heading'>Ingredients</AppText>
                        {recipe.ingredients.map((ingredient, index) => (
                            <AppText key={`${ingredient.id}-${index}`}>
                                • {ingredientLabel(ingredient)}
                            </AppText>
                        ))}
                        {recipe.ingredients.length === 0 && (
                            <AppText tone='muted'>No ingredients provided.</AppText>
                        )}
                        <AppText variant='heading'>Method</AppText>
                        {recipe.instructions.map((step, index) => (
                            <AppText key={index}>
                                {index + 1}. {step}
                            </AppText>
                        ))}
                        {recipe.instructions.length === 0 && (
                            <AppText tone='muted'>No instructions provided.</AppText>
                        )}
                        <AppText variant='caption'>
                            Read-only online content. An internet connection and your configured API
                            key are required.
                        </AppText>
                    </>
                )}
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({ content: { gap: spacing.md } });
