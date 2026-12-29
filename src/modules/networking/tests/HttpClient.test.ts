import { HttpClient } from '../src/HttpClient';

const originalFetch = globalThis.fetch;
const fetchMock = jest.fn();
beforeEach(() => {
    globalThis.fetch = fetchMock;
    fetchMock.mockReset();
});
afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.useRealTimers();
});

function response(status: number, body: unknown) {
    return { ok: status >= 200 && status < 300, status, json: async () => body };
}

test('uses native fetch with encoded queries and a bearer header, not a URL key', async () => {
    fetchMock.mockResolvedValue(response(200, { data: [] }));
    const client = new HttpClient('https://recipeapi.io/api/v1', () => 'demo-token');
    await expect(
        client.get('/recipes', { search: 'rice & beans', page: 1, unused: undefined }),
    ).resolves.toEqual({ data: [] });
    expect(fetchMock).toHaveBeenCalledWith(
        'https://recipeapi.io/api/v1/recipes?search=rice%20%26%20beans&page=1',
        expect.objectContaining({
            method: 'GET',
            headers: { Accept: 'application/json', Authorization: 'Bearer demo-token' },
        }),
    );
});

test('missing configuration and pre-cancelled requests never fetch', async () => {
    await expect(
        new HttpClient('https://recipeapi.io/api/v1', () => '').get('/recipes'),
    ).rejects.toThrow('RECIPE_API_KEY');
    const controller = new AbortController();
    controller.abort();
    await expect(
        new HttpClient('https://recipeapi.io/api/v1', () => 'demo-token').get(
            '/recipes',
            {},
            controller.signal,
        ),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetchMock).not.toHaveBeenCalled();
});

test.each([
    [401, 'access was rejected'],
    [402, 'plan'],
    [404, 'no longer available'],
    [429, 'too many requests'],
    [500, 'unavailable'],
])('sanitizes HTTP %s errors', async (status, message) => {
    fetchMock.mockResolvedValue(
        response(status as number, { error: { message: 'secret upstream details' } }),
    );
    await expect(
        new HttpClient('https://recipeapi.io/api/v1', () => 'demo-token').get('/recipes'),
    ).rejects.toThrow(String(message));
});

test('distinguishes monthly quota exhaustion from rate limits', async () => {
    fetchMock.mockResolvedValue(response(429, { error: { code: 'USAGE_LIMIT_EXCEEDED' } }));
    await expect(
        new HttpClient('https://recipeapi.io/api/v1', () => 'demo-token').get('/recipes'),
    ).rejects.toThrow('monthly quota');
});

test('reports malformed JSON and sanitizes connection failures', async () => {
    const client = new HttpClient('https://recipeapi.io/api/v1', () => 'demo-token');
    fetchMock.mockResolvedValue({
        ok: true,
        json: async () => {
            throw new Error('raw');
        },
    });
    await expect(client.get('/recipes')).rejects.toThrow('unreadable');
    fetchMock.mockRejectedValue(new Error('demo-token internal details'));
    await expect(client.get('/recipes')).rejects.toThrow('Check your connection');
});

test('forwards cancellation and clears the timeout', async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(
        (_url, init) =>
            new Promise((_resolve, reject) => {
                init.signal.addEventListener('abort', () => reject(new Error('abort')));
            }),
    );
    const controller = new AbortController();
    const promise = new HttpClient('https://recipeapi.io/api/v1', () => 'demo-token').get(
        '/recipes',
        {},
        controller.signal,
    );
    controller.abort();
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
    expect(jest.getTimerCount()).toBe(0);
});

test('times out stalled requests without exposing credentials', async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(
        (_url, init) =>
            new Promise((_resolve, reject) => {
                init.signal.addEventListener('abort', () => reject(new Error('abort')));
            }),
    );
    const promise = new HttpClient('https://recipeapi.io/api/v1', () => 'demo-token', 100).get(
        '/recipes',
    );
    await Promise.all([
        expect(promise).rejects.toThrow('timed out'),
        jest.advanceTimersByTimeAsync(100),
    ]);
    expect(jest.getTimerCount()).toBe(0);
});
