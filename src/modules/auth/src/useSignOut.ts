import { useEffect, useRef, useState } from 'react';

import { authErrorMessage } from './authUtils';
import { useAuth } from './useAuth';

export function useSignOut() {
    const auth = useAuth();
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

    async function signOut() {
        if (busy.current) {
            return;
        }
        busy.current = true;
        setPending(true);
        setError(undefined);
        try {
            await auth.signOut();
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
    }

    return { signOut, pending, error };
}
