import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '../../../components/AppText/AppText';
import { Button } from '../../../components/Button/Button';
import { Screen } from '../../../components/Screen/Screen';
import { TextField } from '../../../components/TextField/TextField';
import { spacing } from '../../../theme/tokens';
import { useAuth } from '../../auth/src/useAuth';
import { useRecipe } from '../src/useRecipe';
import { useRecipeForm } from '../src/useRecipeForm';
import { RecipePhoto } from './RecipePhoto';
import { RecipeTypePicker } from './RecipeTypePicker';

export function RecipeFormScreen({
    route,
    navigation: nav,
}: NativeStackScreenProps<navigation.RootStackParamList, 'RecipeForm'>) {
    const auth = useAuth();
    const detail = useRecipe(auth.user?.id ?? '', route.params.id);
    const form = useRecipeForm(auth.user?.id ?? '', detail.recipe, () => nav.goBack());
    if (detail.loading || detail.error) {
        return (
            <Screen>
                {detail.loading ? (
                    <ActivityIndicator accessibilityLabel='Loading recipe' />
                ) : (
                    <>
                        <AppText tone='negative' accessibilityRole='alert'>
                            {detail.error}
                        </AppText>
                        <Button label='Try again' onPress={detail.retry} />
                    </>
                )}
            </Screen>
        );
    }
    const disabled = form.pending || form.picking;
    return (
        <Screen contentContainerStyle={styles.content}>
            <AppText variant='title'>
                {route.params.id ? 'Make it your own' : 'A new favorite'}
            </AppText>
            <AppText tone='muted'>
                Save the ingredients, little details, and steps worth keeping.
            </AppText>
            {form.photoUri && (
                <RecipePhoto uri={form.photoUri} title={form.title || 'your recipe'} />
            )}
            <View style={styles.photoActions}>
                <Button
                    label={form.photoUri ? 'Change photo' : 'Add photo'}
                    variant='secondary'
                    disabled={disabled}
                    loading={form.picking}
                    onPress={form.pickPhoto}
                />
                {form.photoUri && (
                    <Button
                        label='Remove photo'
                        variant='secondary'
                        disabled={disabled}
                        onPress={form.removePhoto}
                    />
                )}
            </View>
            <TextField
                label='Recipe name'
                value={form.title}
                onChangeText={form.setTitle}
                editable={!disabled}
                maxLength={120}
            />
            <TextField
                label='Description'
                value={form.description}
                onChangeText={form.setDescription}
                editable={!disabled}
                multiline
                maxLength={2000}
            />
            <RecipeTypePicker value={form.typeId} onChange={form.setTypeId} disabled={disabled} />
            <TextField
                label='Ingredients'
                accessibilityHint='Enter one ingredient per line'
                placeholder={'1 cup rice\n2 cups water'}
                value={form.ingredients}
                onChangeText={form.setIngredients}
                editable={!disabled}
                multiline
                style={styles.multiline}
            />
            <AppText variant='caption' tone='muted'>
                One ingredient per line, including quantities.
            </AppText>
            <TextField
                label='Cooking steps'
                accessibilityHint='Enter one cooking step per line'
                placeholder={'Rinse the rice.\nAdd water and simmer until tender.'}
                value={form.steps}
                onChangeText={form.setSteps}
                editable={!disabled}
                multiline
                style={styles.multiline}
            />
            <AppText variant='caption' tone='muted'>
                One step per line, in cooking order.
            </AppText>
            {form.error && (
                <AppText accessibilityRole='alert' tone='negative'>
                    {form.error}
                </AppText>
            )}
            <Button
                label='Save recipe'
                loading={form.pending}
                disabled={disabled}
                onPress={form.save}
            />
        </Screen>
    );
}

const styles = StyleSheet.create({
    content: { gap: spacing.md },
    photoActions: { gap: spacing.sm },
    multiline: { minHeight: 144, textAlignVertical: 'top' },
});
