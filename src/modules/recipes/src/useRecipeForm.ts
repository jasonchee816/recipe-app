import { useEffect, useRef, useState } from 'react';
import { launchImageLibrary } from 'react-native-image-picker';

import { recipePhotos, recipeService } from './dependencies';
import { RecipeError, recipeErrorMessage, recipeTypes } from './recipeUtils';

export function useRecipeForm(userId: string, recipe: recipes.Recipe | null, onSaved: () => void) {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [typeId, setTypeId] = useState(recipeTypes[0].id);
    const [ingredients, setIngredients] = useState('');
    const [steps, setSteps] = useState('');
    const [photo, setPhoto] = useState<string | null>();
    const [pending, setPending] = useState(false);
    const [picking, setPicking] = useState(false);
    const [error, setError] = useState<string>();
    const active = useRef(true);
    const busy = useRef(false);
    const pickerBusy = useRef(false);
    const initialized = useRef<string | undefined>(undefined);

    useEffect(() => {
        active.current = true;
        return () => {
            active.current = false;
        };
    }, []);

    useEffect(() => {
        if (recipe && initialized.current !== recipe.id) {
            initialized.current = recipe.id;
            setTitle(recipe.title);
            setDescription(recipe.description);
            setTypeId(recipe.typeId);
            setIngredients(recipe.ingredients.join('\n'));
            setSteps(recipe.steps.join('\n'));
            setPhoto(undefined);
        }
    }, [recipe]);

    async function pickPhoto() {
        if (busy.current || pickerBusy.current) {
            return;
        }
        pickerBusy.current = true;
        setPicking(true);
        setError(undefined);
        try {
            const result = await launchImageLibrary({
                mediaType: 'photo',
                selectionLimit: 1,
                maxWidth: 1800,
                maxHeight: 1800,
                quality: 0.8,
                assetRepresentationMode: 'compatible',
            });
            if (!active.current || result.didCancel) {
                return;
            }
            const asset = result.assets?.[0];
            if (result.errorCode || !asset?.uri) {
                throw new RecipeError('Could not open this photo. Please choose another image.');
            }
            if (asset.fileSize && asset.fileSize > 15 * 1024 * 1024) {
                throw new RecipeError('Choose a photo smaller than 15 MB.');
            }
            setPhoto(asset.uri);
        } catch (failure) {
            if (active.current) {
                setError(recipeErrorMessage(failure));
            }
        } finally {
            pickerBusy.current = false;
            if (active.current) {
                setPicking(false);
            }
        }
    }

    async function save() {
        if (busy.current || pickerBusy.current) {
            return;
        }
        busy.current = true;
        setPending(true);
        setError(undefined);
        try {
            await recipeService.save(
                userId,
                {
                    title,
                    description,
                    typeId,
                    ingredients: ingredients.split('\n'),
                    steps: steps.split('\n'),
                },
                recipe?.id,
                photo,
            );
            if (active.current) {
                onSaved();
            }
        } catch (failure) {
            if (active.current) {
                setError(recipeErrorMessage(failure));
            }
        } finally {
            busy.current = false;
            if (active.current) {
                setPending(false);
            }
        }
    }

    const photoUri =
        photo === undefined ? (recipe?.photo ? recipePhotos.uri(recipe.photo) : null) : photo;
    return {
        title,
        setTitle,
        description,
        setDescription,
        typeId,
        setTypeId,
        ingredients,
        setIngredients,
        steps,
        setSteps,
        photoUri,
        removePhoto: () => setPhoto(null),
        pickPhoto,
        save,
        pending,
        picking,
        error,
    };
}
