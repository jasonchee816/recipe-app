export class NetworkError extends Error {}

export function cancelledRequest() {
    const error = new Error('Request cancelled.');
    error.name = 'AbortError';
    return error;
}

export function networkErrorMessage(error: unknown) {
    return error instanceof NetworkError
        ? error.message
        : 'Could not load online recipes. Please try again.';
}

function statusMessage(status: number, body: unknown) {
    switch (status) {
        case 401:
        case 403:
            return 'Recipe API access was rejected. Check your API key and rebuild the app.';
        case 402:
            return 'This request is not available on your Recipe API plan.';
        case 404:
            return 'This online recipe is no longer available.';
        case 429: {
            const error = body && typeof body === 'object' && 'error' in body ? body.error : null;
            const quota =
                error &&
                typeof error === 'object' &&
                'code' in error &&
                error.code === 'USAGE_LIMIT_EXCEEDED';
            return quota
                ? 'Your Recipe API monthly quota has been reached. Check your plan or try next month.'
                : 'Recipe API is receiving too many requests. Wait a moment, then try again.';
        }
        default:
            return 'The recipe server is unavailable. Please try again later.';
    }
}

/** GET-only JSON transport. Never logs credentials or exposes upstream error bodies. */
export class HttpClient implements networking.JsonClient {
    constructor(
        private readonly baseUrl: string,
        private readonly token: () => string,
        private readonly timeoutMs = 15000,
    ) {}

    async get(path: string, query: networking.Query = {}, signal?: AbortSignal): Promise<unknown> {
        if (signal?.aborted) {
            throw cancelledRequest();
        }
        if (
            !/^https:\/\/[^\s?#]+$/.test(this.baseUrl) ||
            !/^\/[\w/-]+$/.test(path) ||
            path.startsWith('//')
        ) {
            throw new NetworkError('The recipe server configuration is invalid.');
        }
        const token = this.token().trim();
        if (!token) {
            throw new NetworkError(
                'Add RECIPE_API_KEY to your local .env file, then rebuild the app.',
            );
        }
        const parameters = Object.entries(query)
            .filter(([, value]) => value !== undefined)
            .map(
                ([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
            )
            .join('&');
        const url = `${this.baseUrl.replace(/\/$/, '')}${path}${
            parameters ? `?${parameters}` : ''
        }`;
        const controller = new AbortController();
        const cancel = () => controller.abort();
        signal?.addEventListener('abort', cancel);
        let timedOut = false;
        const timer = setTimeout(() => {
            timedOut = true;
            controller.abort();
        }, this.timeoutMs);
        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
                signal: controller.signal,
            });
            let body: unknown;
            try {
                body = await response.json();
            } catch {
                if (response.ok) {
                    throw new NetworkError('The recipe server returned an unreadable response.');
                }
            }
            if (!response.ok) {
                throw new NetworkError(statusMessage(response.status, body));
            }
            return body;
        } catch (error) {
            if (signal?.aborted) {
                throw cancelledRequest();
            }
            if (timedOut) {
                throw new NetworkError('The recipe request timed out. Please try again.');
            }
            if (error instanceof NetworkError) {
                throw error;
            }
            throw new NetworkError(
                'Could not connect to Recipe API. Check your connection and try again.',
            );
        } finally {
            clearTimeout(timer);
            signal?.removeEventListener('abort', cancel);
        }
    }
}
