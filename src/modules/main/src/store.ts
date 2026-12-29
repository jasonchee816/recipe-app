import { configureStore } from '@reduxjs/toolkit';

import authReducer from '../../auth/src/reducers/authReducer';

export const store = configureStore({ reducer: { auth: authReducer } });
