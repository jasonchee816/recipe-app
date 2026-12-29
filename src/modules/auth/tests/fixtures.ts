export function session(overrides: Partial<auth.AuthSession> = {}): auth.AuthSession {
    return {
        version: 1,
        sessionId: 'a'.repeat(64),
        user: { id: 'test-user', email: 'cook@example.com' },
        ...overrides,
    };
}

export function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<T>((done, fail) => {
        resolve = done;
        reject = fail;
    });
    return { promise, resolve, reject };
}
