import { useCallback, useEffect, useRef, useState } from 'react';

import { authErrorMessage } from './authUtils';
import { useAuth } from './useAuth';

export function useSignOut() {
    const { signOut: signOutSession } = useAuth();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string>();
    const busy = useRef(false);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);

    const signOut = useCallback(async () => {
        if (busy.current) {
            return;
        }
        busy.current = true;
        setPending(true);
        setError(undefined);
        try {
            await signOutSession();
        } catch (failure) {
            if (mounted.current) {
                setError(authErrorMessage(failure));
            }
        } finally {
            busy.current = false;
            if (mounted.current) {
                setPending(false);
            }
        }
    }, [signOutSession]);

    return { signOut, pending, error };
}
