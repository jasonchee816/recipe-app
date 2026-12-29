import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';

import { AppText } from '../../../components/AppText/AppText';
import { Button } from '../../../components/Button/Button';
import { Screen } from '../../../components/Screen/Screen';
import { spacing } from '../../../theme/tokens';
import { useAuth } from '../../auth/src/useAuth';
import { recipePhotos } from '../src/dependencies';
import { recipeTypeLabel } from '../src/recipeUtils';
import { useDeleteRecipe } from '../src/useDeleteRecipe';
import { useRecipe } from '../src/useRecipe';
import { RecipePhoto } from './RecipePhoto';

export function RecipeDetailScreen({
    route,
    navigation: nav,
}: NativeStackScreenProps<navigation.RootStackParamList, 'RecipeDetail'>) {
    const auth = useAuth();
    const detail = useRecipe(auth.user?.id ?? '', route.params.id);
    const deletion = useDeleteRecipe(auth.user?.id ?? '', route.params.id, () => nav.goBack());
    const recipe = detail.recipe;

    function confirmDelete() {
        Alert.alert('Delete recipe?', 'This will permanently remove this recipe and its photo.', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: () => {
                    deletion.remove();
                },
            },
        ]);
    }

    return (
        <Screen contentContainerStyle={styles.content}>
            {detail.loading && <ActivityIndicator accessibilityLabel='Loading recipe' />}
            {detail.error && (
                <>
                    <AppText tone='negative' accessibilityRole='alert'>
                        {detail.error}
                    </AppText>
                    <Button label='Try again' onPress={detail.retry} />
                </>
            )}
            {recipe && (
                <>
                    <RecipePhoto
                        uri={recipe.photo ? recipePhotos.uri(recipe.photo) : null}
                        title={recipe.title}
                    />
                    <AppText tone='primary' variant='label'>
                        {recipeTypeLabel(recipe.typeId)}
                    </AppText>
                    <AppText variant='title'>{recipe.title}</AppText>
                    {Boolean(recipe.description) && (
                        <AppText tone='muted'>{recipe.description}</AppText>
                    )}
                    <AppText variant='heading'>Ingredients</AppText>
                    {recipe.ingredients.map((ingredient, index) => (
                        <AppText key={index}>• {ingredient}</AppText>
                    ))}
                    <AppText variant='heading'>Let’s cook</AppText>
                    {recipe.steps.map((step, index) => (
                        <View key={index} style={styles.step}>
                            <AppText tone='primary' variant='label'>
                                Step {index + 1}
                            </AppText>
                            <AppText>{step}</AppText>
                        </View>
                    ))}
                    {deletion.error && (
                        <AppText tone='negative' accessibilityRole='alert'>
                            {deletion.error}
                        </AppText>
                    )}
                    <Button
                        label='Edit recipe'
                        disabled={deletion.pending}
                        onPress={() => nav.navigate('RecipeForm', { id: recipe.id })}
                    />
                    <Button
                        label='Delete recipe'
                        variant='secondary'
                        loading={deletion.pending}
                        onPress={confirmDelete}
                    />
                </>
            )}
        </Screen>
    );
}

const styles = StyleSheet.create({ content: { gap: spacing.md }, step: { gap: spacing.sm } });
