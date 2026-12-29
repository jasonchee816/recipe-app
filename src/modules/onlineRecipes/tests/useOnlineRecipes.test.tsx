import {
    NavigationContext,
    type NavigationProp,
    type ParamListBase,
} from '@react-navigation/native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import { deferred } from '../../auth/tests/fixtures';
import { parseRecipe } from '../src/onlineRecipeUtils';
import { useOnlineRecipes } from '../src/useOnlineRecipes';
import { useOnlineRecipe } from '../src/useOnlineRecipe';
import { apiRecipe } from './fixtures';

const navigation = {
    isFocused: () => true,
    addListener: () => () => undefined,
} as unknown as NavigationProp<ParamListBase>;
function Wrapper({ children }: PropsWithChildren) {
    return <NavigationContext.Provider value={navigation}>{children}</NavigationContext.Provider>;
}
const item = (id: number) => parseRecipe({ ...apiRecipe, id });
function setup() {
    const list = jest.fn<Promise<onlineRecipes.Page>, Parameters<onlineRecipes.Service['list']>>();
    const find = jest.fn<
        Promise<onlineRecipes.Recipe>,
        Parameters<onlineRecipes.Service['find']>
    >();
    const service: onlineRecipes.Service = { list, find };
    return { list, find, service };
}

test('guards concurrent pages, deduplicates and stops at the end', async () => {
    const { list, service } = setup();
    const next = deferred<onlineRecipes.Page>();
    list.mockResolvedValueOnce({ items: [item(1)], nextPage: 2, total: 3 }).mockReturnValueOnce(
        next.promise,
    );
    const { result } = renderHook(() => useOnlineRecipes('', service), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => {
        result.current.loadMore();
        result.current.loadMore();
    });
    expect(list).toHaveBeenCalledTimes(2);
    await act(async () => next.resolve({ items: [item(1), item(2)], nextPage: null, total: 3 }));
    expect(result.current.items.map(row => row.id)).toEqual([1, 2]);
    act(() => result.current.loadMore());
    expect(list).toHaveBeenCalledTimes(2);
    expect(result.current.hasMore).toBe(false);
});

test('search changes abort old requests and ignore late completions', async () => {
    const { list, service } = setup();
    const old = deferred<onlineRecipes.Page>();
    list.mockReturnValueOnce(old.promise).mockResolvedValueOnce({
        items: [item(2)],
        nextPage: null,
        total: 1,
    });
    const { result, rerender } = renderHook(
        ({ search }: { search: string }) => useOnlineRecipes(search, service),
        {
            initialProps: { search: '' },
            wrapper: Wrapper,
        },
    );
    const signal = list.mock.calls[0][2];
    rerender({ search: 'beef' });
    await waitFor(() => expect(result.current.items.map(row => row.id)).toEqual([2]));
    expect(signal?.aborted).toBe(true);
    await act(async () => old.resolve({ items: [item(1)], nextPage: 2, total: 100 }));
    expect(result.current.items.map(row => row.id)).toEqual([2]);
    expect(list).toHaveBeenLastCalledWith(1, 'beef', expect.anything());
});

test('failed load-more preserves items and retries exactly the failed page', async () => {
    const { list, service } = setup();
    list.mockResolvedValueOnce({ items: [item(1)], nextPage: 2, total: 2 })
        .mockRejectedValueOnce(new Error('private'))
        .mockResolvedValueOnce({ items: [item(2)], nextPage: null, total: 2 });
    const { result } = renderHook(() => useOnlineRecipes('', service), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.error).toBeDefined());
    expect(result.current.items).toHaveLength(1);
    act(() => result.current.loadMore());
    expect(list).toHaveBeenCalledTimes(2);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.items).toHaveLength(2));
    expect(list).toHaveBeenLastCalledWith(2, '', expect.anything());
});

test('initial failures can retry and refresh starts again at page one', async () => {
    const { list, service } = setup();
    list.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({
        items: [item(1)],
        nextPage: null,
        total: 1,
    });
    const { result } = renderHook(() => useOnlineRecipes('', service), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.error).toBeDefined());
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.items).toHaveLength(1));
    await act(async () => {
        await result.current.refresh();
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(list.mock.calls.map(call => call[0])).toEqual([1, 1, 1]);
});

test('unmount aborts list requests', async () => {
    const { list, service } = setup();
    const pending = deferred<onlineRecipes.Page>();
    list.mockReturnValue(pending.promise);
    const { unmount } = renderHook(() => useOnlineRecipes('', service), { wrapper: Wrapper });
    unmount();
    expect(list.mock.calls[0][2]?.aborted).toBe(true);
    await act(async () => pending.resolve({ items: [], nextPage: null, total: 0 }));
});

test('detail changes cancel stale IDs and retry errors', async () => {
    const { find, service } = setup();
    const old = deferred<onlineRecipes.Recipe>();
    find.mockReturnValueOnce(old.promise)
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValueOnce(item(2));
    const { result, rerender, unmount } = renderHook(
        ({ id }: { id: number }) => useOnlineRecipe(id, service),
        {
            initialProps: { id: 1 },
            wrapper: Wrapper,
        },
    );
    rerender({ id: 2 });
    await waitFor(() => expect(result.current.error).toBeDefined());
    expect(find.mock.calls[0][1]?.aborted).toBe(true);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.recipe?.id).toBe(2));
    await act(async () => old.resolve(item(1)));
    expect(result.current.recipe?.id).toBe(2);
    unmount();
    expect(find.mock.calls[2][1]?.aborted).toBe(true);
});
