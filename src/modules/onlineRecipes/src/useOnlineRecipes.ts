import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';

import { networkErrorMessage } from '../../networking/src/HttpClient';
import { onlineRecipeService } from './dependencies';

export function useOnlineRecipes(
    search: string,
    service: onlineRecipes.Service = onlineRecipeService,
) {
    const [items, setItems] = useState<onlineRecipes.Recipe[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>();
    const [hasMore, setHasMore] = useState(false);
    const [total, setTotal] = useState(0);
    const active = useRef(false);
    const generation = useRef(0);
    const pending = useRef(false);
    const nextPage = useRef<number | null>(1);
    const failedPage = useRef<number | null>(null);
    const controller = useRef<AbortController | null>(null);

    const load = useCallback(
        async (reset: boolean) => {
            if (!active.current || (!reset && (pending.current || nextPage.current === null))) {
                return;
            }
            if (reset) {
                controller.current?.abort();
                generation.current += 1;
                nextPage.current = 1;
                setItems([]);
                setHasMore(false);
                setTotal(0);
            }
            const request = generation.current;
            const page = reset ? 1 : nextPage.current!;
            const abort = new AbortController();
            controller.current = abort;
            pending.current = true;
            failedPage.current = null;
            setLoading(true);
            setError(undefined);
            try {
                const result = await service.list(page, search, abort.signal);
                if (!active.current || request !== generation.current || abort.signal.aborted) {
                    return;
                }
                nextPage.current = result.nextPage;
                setHasMore(result.nextPage !== null);
                setTotal(result.total);
                setItems(previous => {
                    const merged = new Map((reset ? [] : previous).map(item => [item.id, item]));
                    result.items.forEach(item => merged.set(item.id, item));
                    return [...merged.values()];
                });
            } catch (failure) {
                if (active.current && request === generation.current && !abort.signal.aborted) {
                    failedPage.current = page;
                    setError(networkErrorMessage(failure));
                }
            } finally {
                if (active.current && request === generation.current) {
                    pending.current = false;
                    setLoading(false);
                }
            }
        },
        [search, service],
    );

    useFocusEffect(
        useCallback(() => {
            active.current = true;
            load(true);
            return () => {
                active.current = false;
                generation.current += 1;
                controller.current?.abort();
                pending.current = false;
            };
        }, [load]),
    );

    return {
        items,
        loading,
        error,
        hasMore,
        total,
        refresh: () => load(true),
        loadMore: () => {
            if (failedPage.current === null) {
                load(false);
            }
        },
        retry: () => {
            if (!pending.current && failedPage.current !== null) {
                load(failedPage.current === 1);
            }
        },
    };
}
