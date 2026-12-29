import type { store } from '../src/store';

declare global {
    namespace main {
        type AppStore = typeof store;
        type RootState = ReturnType<AppStore['getState']>;
    }
}
