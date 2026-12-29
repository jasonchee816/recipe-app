import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';

import { networkErrorMessage } from '../../networking/src/HttpClient';
import { onlineRecipeService } from './dependencies';

export function useOnlineRecipe(id: number, service: onlineRecipes.Service = onlineRecipeService) {
    const [recipe, setRecipe] = useState<onlineRecipes.Recipe | null>(null);
    const [error, setError] = useState<string>();
    const [loading, setLoading] = useState(true);
    const active = useRef(false);
    const request = useRef<AbortController | null>(null);

    const load = useCallback(() => {
        if (!active.current) {
            return;
        }
        request.current?.abort();
        const controller = new AbortController();
        request.current = controller;
        setRecipe(null);
        setError(undefined);
        setLoading(true);
        service
            .find(id, controller.signal)
            .then(result => {
                if (!controller.signal.aborted) {
                    setRecipe(result);
                }
            })
            .catch(failure => {
                if (!controller.signal.aborted) {
                    setError(networkErrorMessage(failure));
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });
    }, [service, id]);

    useFocusEffect(
        useCallback(() => {
            active.current = true;
            load();
            return () => {
                active.current = false;
                request.current?.abort();
            };
        }, [load]),
    );

    return { recipe, error, loading, retry: load };
}
