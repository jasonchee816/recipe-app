import { createReducer } from '@reduxjs/toolkit';

import { AuthActions } from '../actions/authActions';
import { AUTH_INITIAL_STATE } from '../constants/authConstants';

const authReducer = createReducer(AUTH_INITIAL_STATE, builder =>
    builder.addCase(AuthActions.authChanged, (_, action) => action.payload),
);

export default authReducer;
