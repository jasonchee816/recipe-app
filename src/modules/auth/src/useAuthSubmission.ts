import { useEffect, useRef, useState } from 'react';

import { authErrorMessage } from './authUtils';
import { useAuth } from './useAuth';

export function useAuthSubmission(kind: 'signIn' | 'signUp') {
    const auth = useAuth();
    const [notice, setNotice] = useState<string>();
    const [pending, setPending] = useState(false);
    const busy = useRef(false);
    const mounted = useRef(true);
    const request = useRef<AbortController | null>(null);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            request.current?.abort();
        };
    }, []);

    async function send(credentials: auth.Credentials) {
        if (busy.current) {
            return;
        }
        busy.current = true;
        const controller = new AbortController();
        request.current = controller;
        setPending(true);
        setNotice(undefined);
        try {
            await auth[kind](credentials, controller.signal);
        } catch (error) {
            if (mounted.current) {
                setNotice(authErrorMessage(error));
            }
        } finally {
            busy.current = false;
            request.current = null;
            if (mounted.current) {
                setPending(false);
            }
        }
    }

    return { notice: notice ?? auth.notice, setNotice, pending, send };
}
