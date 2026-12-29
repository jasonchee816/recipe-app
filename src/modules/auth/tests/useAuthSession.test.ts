import { renderHook } from '@testing-library/react-native';

import { useAuthSession } from '../src/useAuthSession';
import { AuthError } from '../src/authUtils';
import { deferred, session } from './fixtures';

const credentials = { email: 'cook@example.com', password: 'recipe-password' };

function setup(saved: auth.AuthSession | null = null) {
    const service = {
        signIn: jest.fn().mockResolvedValue(session()),
        signUp: jest.fn().mockResolvedValue(session()),
        restore: jest.fn().mockResolvedValue(session()),
    };
    const storage = {
        read: jest.fn().mockResolvedValue(saved),
        write: jest.fn().mockResolvedValue(undefined),
        clear: jest.fn().mockResolvedValue(undefined),
    };
    const publish = jest.fn();
    const { result, unmount } = renderHook(() => useAuthSession(service, storage, publish));
    const controller = { ...result.current, dispose: unmount };
    return { controller, service, storage, publish };
}

test('restores absent and existing local sessions', async () => {
    const empty = setup();
    await empty.controller.restore();
    expect(empty.publish).toHaveBeenCalledWith({ status: 'signedOut', user: null });
    expect(empty.service.restore).not.toHaveBeenCalled();
    const saved = setup(session());
    await saved.controller.restore();
    expect(saved.service.restore).toHaveBeenCalledWith(session(), expect.any(AbortSignal));
    expect(saved.publish).toHaveBeenCalledWith({ status: 'signedIn', user: session().user });
});

test.each(['signIn', 'signUp'] as const)(
    '%s persists before publishing user metadata only',
    async kind => {
        const { controller, storage, publish } = setup();
        await controller.authenticate(kind, credentials);
        expect(storage.write).toHaveBeenCalledWith(session());
        expect(publish).toHaveBeenCalledWith({ status: 'signedIn', user: session().user });
        expect(JSON.stringify(publish.mock.calls)).not.toContain('sessionId');
        expect(storage.write.mock.invocationCallOrder[0]).toBeLessThan(
            publish.mock.invocationCallOrder[0],
        );
    },
);

test('secure storage failure never grants access', async () => {
    const { controller, storage, publish } = setup();
    storage.write.mockRejectedValue(new AuthError('Secure storage unavailable.'));
    await expect(controller.authenticate('signIn', credentials)).rejects.toThrow('Secure storage');
    expect(publish).not.toHaveBeenCalled();
});

test('storage failure during restoration preserves credentials and supports retry', async () => {
    const { controller, storage, publish } = setup(session());
    storage.read.mockRejectedValueOnce(new AuthError('Unlock your device.'));
    await controller.restore();
    expect(publish).toHaveBeenLastCalledWith({
        status: 'unavailable',
        user: null,
        notice: 'Unlock your device.',
    });
    expect(storage.clear).not.toHaveBeenCalled();
    await controller.restore();
    expect(publish).toHaveBeenLastCalledWith({ status: 'signedIn', user: session().user });
});

test('missing accounts invalidate saved sessions', async () => {
    const { controller, service, storage, publish } = setup(session());
    service.restore.mockRejectedValue(new AuthError('Account unavailable.', true));
    await controller.restore();
    expect(storage.clear).toHaveBeenCalledTimes(1);
    expect(publish).toHaveBeenLastCalledWith({
        status: 'signedOut',
        user: null,
        notice: 'Account unavailable.',
    });
});

test('failed invalid-session removal blocks access and reports the error', async () => {
    const { controller, service, storage, publish } = setup(session());
    service.restore.mockRejectedValue(new AuthError('Account unavailable.', true));
    storage.clear.mockRejectedValue(new AuthError('Unlock your device.'));
    await controller.restore();
    expect(publish).toHaveBeenLastCalledWith({
        status: 'unavailable',
        user: null,
        notice: 'Unlock your device.',
    });
});

test('prevents duplicate authentication and coalesces restoration', async () => {
    const { controller, service } = setup();
    const pending = deferred<auth.AuthSession>();
    service.signIn.mockReturnValueOnce(pending.promise);
    const first = controller.authenticate('signIn', credentials);
    await expect(controller.authenticate('signIn', credentials)).rejects.toThrow('in progress');
    await controller.restore();
    pending.resolve(session());
    await first;
    expect(service.signIn).toHaveBeenCalledTimes(1);
    expect(service.restore).not.toHaveBeenCalled();
});

test('logout persists until a fresh login without deleting the account', async () => {
    const { controller, storage, publish } = setup(session());
    await controller.restore();
    await controller.signOut();
    expect(storage.clear).toHaveBeenCalledTimes(1);
    expect(publish).toHaveBeenLastCalledWith({ status: 'signedOut', user: null });
});

test('failed logout does not falsely navigate to login', async () => {
    const { controller, storage, publish } = setup(session());
    await controller.restore();
    storage.clear.mockRejectedValue(new AuthError('Could not remove saved session.'));
    await expect(controller.signOut()).rejects.toThrow('Could not remove');
    expect(publish).toHaveBeenLastCalledWith({ status: 'signedIn', user: session().user });
});

test('late authentication cannot restore access after logout', async () => {
    const { controller, service, storage, publish } = setup();
    const pending = deferred<auth.AuthSession>();
    service.signIn.mockReturnValueOnce(pending.promise);
    const login = controller.authenticate('signIn', credentials);
    await controller.signOut();
    pending.resolve(session());
    await login;
    expect(storage.write).not.toHaveBeenCalled();
    expect(publish).toHaveBeenLastCalledWith({ status: 'signedOut', user: null });
});

test('logout waits for in-flight secure writes then removes credentials', async () => {
    const { controller, storage, publish } = setup();
    const pending = deferred<void>();
    storage.write.mockReturnValueOnce(pending.promise);
    const login = controller.authenticate('signIn', credentials);
    await Promise.resolve();
    await Promise.resolve();
    const logout = controller.signOut();
    pending.resolve();
    await Promise.all([login, logout]);
    expect(storage.clear).toHaveBeenCalled();
    expect(publish).toHaveBeenLastCalledWith({ status: 'signedOut', user: null });
    expect(publish).not.toHaveBeenCalledWith(expect.objectContaining({ status: 'signedIn' }));
});

test.each(['dispose', 'cancel'] as const)(
    '%s rejects late results and cancels work',
    async kind => {
        const { controller, service, storage, publish } = setup();
        const pending = deferred<auth.AuthSession>();
        service.signIn.mockReturnValueOnce(pending.promise);
        const request = new AbortController();
        const login = controller.authenticate('signIn', credentials, request.signal);
        if (kind === 'dispose') {
            controller.dispose();
        } else {
            request.abort();
        }
        expect(service.signIn.mock.calls[0][1].aborted).toBe(true);
        pending.resolve(session());
        await login;
        expect(storage.write).not.toHaveBeenCalled();
        expect(publish).not.toHaveBeenCalled();
    },
);

test('cancellation during native session persistence removes the late write', async () => {
    const { controller, storage, publish } = setup();
    const pending = deferred<void>();
    storage.write.mockReturnValueOnce(pending.promise);
    const request = new AbortController();
    const login = controller.authenticate('signIn', credentials, request.signal);
    await Promise.resolve();
    await Promise.resolve();
    request.abort();
    pending.resolve();
    await login;
    expect(storage.clear).toHaveBeenCalledTimes(1);
    expect(publish).not.toHaveBeenCalled();
});

test('no expiry timer is scheduled for a local session', async () => {
    jest.useFakeTimers();
    try {
        const { controller, publish } = setup(session());
        await controller.restore();
        jest.advanceTimersByTime(365 * 24 * 60 * 60 * 1000);
        expect(jest.getTimerCount()).toBe(0);
        expect(publish).toHaveBeenLastCalledWith({ status: 'signedIn', user: session().user });
    } finally {
        jest.useRealTimers();
    }
});

test('rerender keeps actions stable and does not interrupt pending authentication', async () => {
    const pending = deferred<auth.AuthSession>();
    const service = {
        signIn: jest.fn().mockReturnValue(pending.promise),
        signUp: jest.fn().mockResolvedValue(session()),
        restore: jest.fn().mockResolvedValue(session()),
    };
    const storage = {
        read: jest.fn().mockResolvedValue(null),
        write: jest.fn().mockResolvedValue(undefined),
        clear: jest.fn().mockResolvedValue(undefined),
    };
    const publish = jest.fn();
    const { result, rerender } = renderHook(() => useAuthSession(service, storage, publish));
    const actions = result.current;
    const login = actions.authenticate('signIn', credentials);
    rerender({});
    expect(result.current).toBe(actions);
    expect(service.signIn.mock.calls[0][1].aborted).toBe(false);
    pending.resolve(session());
    await login;
    expect(storage.write).toHaveBeenCalledWith(session());
    expect(publish).toHaveBeenCalledWith({ status: 'signedIn', user: session().user });
});
