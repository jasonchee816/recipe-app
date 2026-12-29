import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';

import { recipeService } from './dependencies';
import { recipeErrorMessage } from './recipeUtils';

export function useRecipeList(
    userId: string,
    typeId: string,
    service: recipes.Service = recipeService,
) {
    const [items, setItems] = useState<recipes.Recipe[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>();
    const [hasMore, setHasMore] = useState(false);
    const generation = useRef(0);
    const pending = useRef(false);
    const cursor = useRef<recipes.Cursor | null>(null);
    const active = useRef(false);

    const load = useCallback(
        async (reset: boolean) => {
            if (!userId || !active.current || (!reset && (pending.current || !cursor.current))) {
                return;
            }
            const request = reset ? ++generation.current : generation.current;
            pending.current = true;
            setLoading(true);
            setError(undefined);
            if (reset) {
                cursor.current = null;
                setItems([]);
                setHasMore(false);
            }
            try {
                const page = await service.list(userId, {
                    typeId: typeId || undefined,
                    cursor: reset ? null : cursor.current,
                });
                if (!active.current || request !== generation.current) {
                    return;
                }
                cursor.current = page.nextCursor;
                setHasMore(page.nextCursor !== null);
                setItems(previous => {
                    const merged = new Map((reset ? [] : previous).map(item => [item.id, item]));
                    page.items.forEach(item => merged.set(item.id, item));
                    return [...merged.values()];
                });
            } catch (failure) {
                if (active.current && request === generation.current) {
                    setError(recipeErrorMessage(failure));
                }
            } finally {
                if (active.current && request === generation.current) {
                    pending.current = false;
                    setLoading(false);
                }
            }
        },
        [service, typeId, userId],
    );

    useFocusEffect(
        useCallback(() => {
            active.current = true;
            load(true);
            return () => {
                active.current = false;
                generation.current += 1;
                pending.current = false;
            };
        }, [load]),
    );

    return {
        items,
        loading,
        error,
        hasMore,
        refresh: () => {
            load(true);
        },
        loadMore: () => {
            if (!error) {
                load(false);
            }
        },
        retry: () => {
            load(cursor.current === null);
        },
    };
}
