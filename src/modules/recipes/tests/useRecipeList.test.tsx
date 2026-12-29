import {
    NavigationContext,
    type NavigationProp,
    type ParamListBase,
} from '@react-navigation/native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import { deferred } from '../../auth/tests/fixtures';
import { sampleRecipes } from '../data/sampleRecipes';
import { useRecipeList } from '../src/useRecipeList';

const navigation = {
    isFocused: () => true,
    addListener: () => () => undefined,
} as unknown as NavigationProp<ParamListBase>;

function Wrapper({ children }: PropsWithChildren) {
    return <NavigationContext.Provider value={navigation}>{children}</NavigationContext.Provider>;
}

function item(id: string): recipes.Recipe {
    return { ...sampleRecipes[0], id, userId: 'alice', photo: null, createdAt: 1, updatedAt: 1 };
}

function setup() {
    const list = jest.fn<Promise<recipes.Page>, [string, recipes.PageQuery]>();
    const service: recipes.Service = { list, find: jest.fn(), save: jest.fn(), remove: jest.fn() };
    return { list, service };
}

test('blocks concurrent load-more, deduplicates IDs and stops at the end', async () => {
    const { list, service } = setup();
    const next = deferred<recipes.Page>();
    list.mockResolvedValueOnce({ items: [item('a')], nextCursor: { createdAt: 1, id: 'a' } });
    list.mockReturnValueOnce(next.promise);
    const { result } = renderHook(() => useRecipeList('alice', '', service), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => {
        result.current.loadMore();
        result.current.loadMore();
    });
    expect(list).toHaveBeenCalledTimes(2);
    await act(async () => {
        next.resolve({ items: [item('a'), item('b')], nextCursor: null });
    });
    expect(result.current.items.map(value => value.id)).toEqual(['a', 'b']);
    expect(result.current.hasMore).toBe(false);
    act(() => result.current.loadMore());
    expect(list).toHaveBeenCalledTimes(2);
});

test('filter changes reset cursor and ignore stale page completions', async () => {
    const { list, service } = setup();
    const old = deferred<recipes.Page>();
    list.mockReturnValueOnce(old.promise);
    list.mockResolvedValueOnce({ items: [item('dinner')], nextCursor: null });
    const { result, rerender } = renderHook(
        ({ typeId }: { typeId: string }) => useRecipeList('alice', typeId, service),
        {
            initialProps: { typeId: '' },
            wrapper: Wrapper,
        },
    );
    rerender({ typeId: 'dinner' });
    await waitFor(() => expect(result.current.items.map(value => value.id)).toEqual(['dinner']));
    await act(async () => {
        old.resolve({ items: [item('stale')], nextCursor: { createdAt: 1, id: 'stale' } });
    });
    expect(result.current.items.map(value => value.id)).toEqual(['dinner']);
    expect(list).toHaveBeenLastCalledWith('alice', { typeId: 'dinner', cursor: null });
    expect(result.current.hasMore).toBe(false);
});

test('failed load-more preserves pages and retries the same cursor', async () => {
    const { list, service } = setup();
    const cursor = { createdAt: 1, id: 'a' };
    list.mockResolvedValueOnce({ items: [item('a')], nextCursor: cursor });
    list.mockRejectedValueOnce(new Error('native details'));
    list.mockResolvedValueOnce({ items: [item('b')], nextCursor: null });
    const { result } = renderHook(() => useRecipeList('alice', '', service), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.error).toBeDefined());
    expect(result.current.items.map(value => value.id)).toEqual(['a']);
    act(() => result.current.loadMore());
    expect(list).toHaveBeenCalledTimes(2);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.items).toHaveLength(2));
    expect(list).toHaveBeenLastCalledWith('alice', { typeId: undefined, cursor });
});

test('unmount ignores pending completions', async () => {
    const { list, service } = setup();
    const pending = deferred<recipes.Page>();
    list.mockReturnValueOnce(pending.promise);
    const { unmount } = renderHook(() => useRecipeList('alice', '', service), { wrapper: Wrapper });
    unmount();
    await act(async () => {
        pending.resolve({ items: [item('late')], nextCursor: null });
    });
    expect(list).toHaveBeenCalledTimes(1);
});
