# Main module

`src/store.ts` exports one module-level Redux store. `typings/index.ts` contains
the type-only `main` namespace for the store and state types.
Feature modules own their reducers; the main module combines them.

Use `useSelector` and `useDispatch` directly from React Redux. Feature selectors
live in their own selector files and accept `main.RootState`, so selected values
are inferred without hook wrappers. Memoize derived values with Redux
Toolkit's `createSelector` when needed; direct state lookups need no caching.
Keep passwords, session records and database keys outside Redux.

The store lives for the app process. Provider cleanup resets auth to `restoring`
without deleting the saved session, so remounts revalidate it before showing user
content. Tests that directly change the shared store must reset their state.
