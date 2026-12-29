import { useEffect, useMemo, useRef } from 'react';

import { AuthError, authErrorMessage } from './authUtils';

/** Coordinates secure session operations without putting secrets in React state or Redux. */
export function useAuthSession(
    service: auth.AuthService,
    storage: auth.SessionStorage,
    publish: (state: auth.AuthState) => void,
): auth.AuthSessionActions {
    const active = useRef<AbortController | undefined>(undefined);
    const storageQueue = useRef<Promise<unknown>>(Promise.resolve());
    const mounted = useRef(false);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            active.current?.abort();
            active.current = undefined;
        };
    }, [service, storage, publish]);

    return useMemo(() => {
        function stored<T>(operation: () => Promise<T>): Promise<T> {
            const next = storageQueue.current.then(operation);
            storageQueue.current = next.catch(() => undefined);
            return next;
        }

        function current(request: AbortController) {
            return mounted.current && active.current === request && !request.signal.aborted;
        }

        async function restore() {
            if (active.current || !mounted.current) {
                return;
            }
            const request = new AbortController();
            active.current = request;
            try {
                const saved = await stored(() => storage.read());
                if (!current(request)) {
                    return;
                }
                if (!saved) {
                    publish({ status: 'signedOut', user: null });
                    return;
                }
                const session = await service.restore(saved, request.signal);
                if (current(request)) {
                    publish({ status: 'signedIn', user: session.user });
                }
            } catch (error) {
                if (!current(request)) {
                    return;
                }
                if (error instanceof AuthError && error.invalidSession) {
                    try {
                        await stored(() => storage.clear());
                        if (current(request)) {
                            publish({ status: 'signedOut', user: null, notice: error.message });
                        }
                    } catch (storageError) {
                        if (current(request)) {
                            publish({
                                status: 'unavailable',
                                user: null,
                                notice: authErrorMessage(storageError),
                            });
                        }
                    }
                } else {
                    publish({
                        status: 'unavailable',
                        user: null,
                        notice: authErrorMessage(error),
                    });
                }
            } finally {
                if (active.current === request) {
                    active.current = undefined;
                }
            }
        }

        async function authenticate(
            kind: 'signIn' | 'signUp',
            credentials: auth.Credentials,
            signal?: AbortSignal,
        ) {
            if (active.current || !mounted.current) {
                throw new AuthError('Another sign-in operation is in progress. Please try again.');
            }
            const request = new AbortController();
            active.current = request;
            const abort = () => request.abort();
            signal?.addEventListener('abort', abort);
            if (signal?.aborted) {
                abort();
            }
            try {
                if (!current(request)) {
                    return;
                }
                const session = await service[kind](credentials, request.signal);
                if (!current(request)) {
                    return;
                }
                await stored(async () => {
                    if (!current(request)) {
                        return;
                    }
                    await storage.write(session);
                    // A native write cannot be cancelled; don't leave a cancelled login persisted.
                    if (!current(request)) {
                        await storage.clear();
                    }
                });
                if (current(request)) {
                    publish({ status: 'signedIn', user: session.user });
                }
            } finally {
                signal?.removeEventListener('abort', abort);
                if (active.current === request) {
                    active.current = undefined;
                }
            }
        }

        async function signOut() {
            if (!mounted.current) {
                return;
            }
            active.current?.abort();
            const request = new AbortController();
            active.current = request;
            try {
                await stored(() => storage.clear());
                if (current(request)) {
                    publish({ status: 'signedOut', user: null });
                }
            } finally {
                if (active.current === request) {
                    active.current = undefined;
                }
            }
        }

        return { authenticate, restore, signOut };
    }, [service, storage, publish]);
}
