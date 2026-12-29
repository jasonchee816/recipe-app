import { createAction } from '@reduxjs/toolkit';

export const AuthActions = {
    authChanged: createAction<auth.AuthState>('AUTH/AUTH_CHANGED'),
};
