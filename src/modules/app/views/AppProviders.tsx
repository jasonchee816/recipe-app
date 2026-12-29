import { useEffect, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthActions } from '../../auth/src/actions/authActions';
import { store } from '../../main/src/store';
import { useAuthSession } from '../../auth/src/useAuthSession';
import { authService, sessionStorage } from '../../auth/src/dependencies';
import { AuthContext } from '../../auth/src/useAuth';

function publishAuth(state: auth.AuthState) {
    store.dispatch(AuthActions.authChanged(state));
}

export function AppProviders({ children }: PropsWithChildren) {
    const session = useAuthSession(authService, sessionStorage, publishAuth);

    useEffect(() => {
        session.restore();
        const subscription = AppState.addEventListener('change', state => {
            if (state === 'active') {
                session.restore();
            }
        });
        return () => {
            subscription.remove();
            // The store outlives this provider; a remount must restore before granting access.
            publishAuth({ status: 'restoring', user: null });
        };
    }, [session]);

    return (
        <SafeAreaProvider>
            <Provider store={store}>
                <AuthContext.Provider value={session}>{children}</AuthContext.Provider>
            </Provider>
        </SafeAreaProvider>
    );
}
