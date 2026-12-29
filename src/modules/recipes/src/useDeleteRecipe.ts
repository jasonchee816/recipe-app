import { useEffect, useRef, useState } from 'react';

import { recipeService } from './dependencies';
import { recipeErrorMessage } from './recipeUtils';

export function useDeleteRecipe(userId: string, id: string, onDeleted: () => void) {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string>();
    const active = useRef(true);
    const busy = useRef(false);
    useEffect(() => {
        active.current = true;
        return () => {
            active.current = false;
        };
    }, []);

    async function remove() {
        if (busy.current) {
            return;
        }
        busy.current = true;
        setPending(true);
        setError(undefined);
        try {
            await recipeService.remove(userId, id);
            if (active.current) {
                onDeleted();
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
    return { remove, pending, error };
}
