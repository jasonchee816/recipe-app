import { AuthActions } from '../src/actions/authActions';
import { AUTH_INITIAL_STATE } from '../src/constants/authConstants';
import authReducer from '../src/reducers/authReducer';

test('starts in restoring state and ignores unrelated actions', () => {
    expect(authReducer(undefined, { type: 'INIT' })).toEqual(AUTH_INITIAL_STATE);
    expect(authReducer(AUTH_INITIAL_STATE, { type: 'UNRELATED' })).toBe(AUTH_INITIAL_STATE);
});

test('replaces auth state and clears stale user metadata and notices', () => {
    const signedIn: auth.AuthState = {
        status: 'signedIn',
        user: { id: 'test-user', email: 'cook@example.com' },
    };
    const unavailable: auth.AuthState = {
        status: 'unavailable',
        user: null,
        notice: 'Please try again.',
    };

    const authenticated = authReducer(undefined, AuthActions.authChanged(signedIn));
    expect(authenticated).toEqual(signedIn);
    const failed = authReducer(authenticated, AuthActions.authChanged(unavailable));
    expect(failed).toEqual(unavailable);
    expect(authReducer(failed, AuthActions.authChanged(AUTH_INITIAL_STATE))).toEqual(
        AUTH_INITIAL_STATE,
    );
});
