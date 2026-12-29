import { createContext, useContext } from 'react';
import { useSelector } from 'react-redux';

import { selectAuth } from './authSelectors';

export const AuthContext = createContext<auth.AuthSessionActions | null>(null);

export function useAuth() {
    const session = useContext(AuthContext);
    const state = useSelector(selectAuth);
    if (!session) {
        throw new Error('useAuth must be used within AppProviders.');
    }
    return {
        ...state,
        signIn: session.authenticate.bind(null, 'signIn'),
        signUp: session.authenticate.bind(null, 'signUp'),
        signOut: session.signOut,
        retry: session.restore,
    };
}
