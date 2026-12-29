# Authentication module

Device-local email/password authentication; no backend server.
Accounts work on this installation only. There is no email verification, recovery
or cross-device sync.

## Structure

-   `typings/index.ts` contains the type-only `auth` namespace for account,
    credential, session, state and service contracts. Runtime guards and error
    helpers live in `src/authUtils.ts`, not in the typings file.
-   `LocalAuthService` uses an `AccountRepository` and direct auth utility functions.
    It normalizes emails, preserves exact passwords, handles duplicate accounts and
    restores account metadata. Screens never access SQLite or native crypto directly.
-   `SQLiteAccountRepository` lives in persistence and uses parameterized SQL with
    a case-insensitive unique email constraint, including concurrent sign-up protection.
-   `authUtils.ts` exports `hashPassword`, `verifyPassword`, and `generateAuthId`.
    Password hashing uses native async PBKDF2-SHA256: 600,000 iterations, random
    16-byte salts, 32-byte derived keys, and library timing-safe comparison. Only
    hashes/salts/iteration counts are persisted, in a SQLCipher-encrypted database.
-   `useAuthSession` serializes Keychain writes/removal, prevents duplicate submissions,
    rejects stale/cancelled results, and grants access only after secure persistence.
    There are no refresh tokens, expiry timers or network requests. A session lasts
    until logout; restoration checks that the local account still exists.
-   `main/src/store.ts` owns the app-wide Redux store; auth keeps its own reducer.
    `src/actions/authActions.ts` declares action creators, `src/constants/authConstants.ts`
    holds initial state, and `src/reducers/authReducer.ts` handles actions with
    `createReducer`. Auth state is replaced together and is not persisted through Redux.
    `src/authSelectors.ts` exposes typed selectors consumed with React Redux's
    `useSelector` directly.
-   `src/dependencies.ts` exports module-level auth service and session storage
    instances. Construction performs no database or Keychain I/O. Operation refs
    remain local to the session hook and are cleaned up when the provider unmounts.
-   `AppProviders` composes dependencies and the session hook. Foreground events restore from
    secure storage; subscriptions and cancellation signals are cleaned up on unmount.
-   Redux contains auth status and user ID/email only; session records stay in Keychain.

## UI

The existing olive/lilac, rounded design system, WebP logo, top-aligned forms,
native back header and sticky keyboard-aware submit CTAs are preserved. Only the
emphasized inline Sign up/Sign in text is pressable. Password toggles use Font
Awesome eye/eye-slash icons with pressed opacity and accessible labels.

Forms use hooks and plain TypeScript validation. Sign-up needs a valid email, at
least eight password characters and exact confirmation. Login needs a valid email
and nonempty password. Populated fields validate immediately; clearing them hides
errors. Invalid/pending submissions are disabled; no touched state is used.

## Verification

Tests cover service logic, established password APIs, real SQLite queries, secure
storage, cancellation, session lifecycle, navigation and offline sign-up/login/logout.
Node crypto/SQLite stand in for native modules; native SQLCipher/Keychain/Nitro
behavior and compilation still require iOS and Android device verification.
