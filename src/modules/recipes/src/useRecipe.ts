import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';

import { recipeService } from './dependencies';
import { recipeErrorMessage } from './recipeUtils';

export function useRecipe(userId: string, id?: string) {
    const [recipe, setRecipe] = useState<recipes.Recipe | null>(null);
    const [loading, setLoading] = useState(Boolean(id));
    const [error, setError] = useState<string>();
    const [attempt, setAttempt] = useState(0);
    const [focused, setFocused] = useState(false);

    useFocusEffect(
        useCallback(() => {
            setFocused(true);
            return () => setFocused(false);
        }, []),
    );

    useEffect(() => {
        if (!focused) {
            return;
        }
        let active = true;
        setRecipe(null);
        setError(undefined);
        setLoading(Boolean(id));
        if (id && userId) {
            recipeService
                .find(userId, id)
                .then(value => {
                    if (active) {
                        setRecipe(value);
                        if (!value) {
                            setError('This recipe is no longer available.');
                        }
                    }
                })
                .catch(failure => {
                    if (active) {
                        setError(recipeErrorMessage(failure));
                    }
                })
                .finally(() => {
                    if (active) {
                        setLoading(false);
                    }
                });
        }
        return () => {
            active = false;
        };
    }, [userId, id, attempt, focused]);

    return { recipe, loading, error, retry: () => setAttempt(value => value + 1) };
}
