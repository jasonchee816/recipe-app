# RecipeApp

A React Native CLI + TypeScript recipe app with offline, device-local email/password
authentication. Accounts are stored in encrypted SQLite (SQLCipher); sessions and the
database encryption key use platform-backed Keychain storage. Sign-up/sign-in open a
user-owned recipe collection. Sessions persist across restarts until logout, without expiry
or networking. Local recipe CRUD, persistent photos, type filtering and infinite scrolling
are implemented. Online recipe browsing, search, details and infinite scrolling use
RecipeAPI.io with a developer-provided demo key.

## Requirements

-   Node.js 22.13.0+ (Node.js 24 is used by CI). SQL tests use built-in `node:sqlite`.
-   Corepack and the project's pinned Yarn 4.19.0.
-   Android: JDK 17+ compatible with the installed Gradle version, Android SDK 37,
    build tools 37.0.0, and NDK 28.2.13676358 (see `android/build.gradle`).
-   iOS: macOS, Xcode compatible with React Native 0.89, Ruby, Bundler, and the gems
    specified in `Gemfile`.

Follow the [React Native environment setup](https://reactnative.dev/docs/set-up-your-environment)
for the platform you want to build.

## Install

On macOS, install the Ruby dependencies first with `bundle install` from the
project root. Yarn's `postinstall` hook automatically runs `bundle exec pod install`
inside `ios/` on macOS without changing your terminal's working directory.
Linux and Windows skip this step.

```sh
corepack enable
yarn install --immutable
```

Install [Corepack](https://github.com/nodejs/corepack) first if it is not available.
Corepack reads `packageManager` in `package.json` and selects Yarn 4.19.0.
`.yarnrc.yml` selects the conventional `node_modules` linker for native tooling.

Use `yarn install` when intentionally updating dependencies, and
`yarn install --immutable` for clean checkouts and CI. Keep `yarn.lock`; do not
generate `package-lock.json` or install Yarn as a project dependency.

For a JavaScript/Android-only install on macOS, explicitly skip CocoaPods with:

```sh
SKIP_POD_INSTALL=1 yarn install --immutable
```

To run the hook manually (including after a skipped install), use `yarn postinstall`.
A CocoaPods failure causes the install hook to fail rather than silently hiding it.

If a trusted corporate certificate causes `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`,
use Node.js 22.19.0+ or 24+ and run:

```sh
NODE_USE_SYSTEM_CA=1 yarn install --immutable
```

This includes system-trusted certificates. Do not disable TLS verification.

## Run

Start Metro in one terminal:

```sh
yarn start
```

### Android

Start an emulator or connect a device, then:

```sh
yarn android
```

Native modules are autolinked. The Android app uses the `react-native-config`
dotenv integration and installs the `react-native-screens` fragment factory for
Activity recreation. Photo selection will use the system library picker;
camera capture and broad storage permissions are not part of the initial scope.

### iOS

**This checkout uses CocoaPods**, not Swift Package Manager. After installing Ruby
dependencies from the project root, Yarn installs pods automatically on macOS:

```sh
bundle install
yarn install --immutable
```

From the project root, run:

```sh
yarn ios
```

Open `ios/RecipeApp.xcworkspace` for Xcode builds after installing pods. Run
`yarn postinstall` from the project root if you need to install pods manually.
Do not initialize SPM alongside this CocoaPods setup.

The app declares photo-library usage and supports portrait and landscape.
The New Architecture remains enabled on both platforms.

## Quality checks

```sh
yarn format          # Apply Prettier formatting
yarn format:check    # Verify formatting without changes
yarn lint            # ESLint, with warnings treated as failures
yarn lint:fix        # Apply ESLint fixes
yarn typecheck       # Strict TypeScript checking
yarn test --watch=false --runInBand
yarn check           # Run all of the checks above (without auto-fixing)
```

Prettier follows the reference app's four-space indentation, 100-character width,
and single quotes. ESLint checks Hooks, unused code, type imports, explicit `any`,
duplicate imports, and accidental console logging. Native build outputs,
dependencies, and vendored files are excluded from source checks.

GitHub Actions runs an immutable install followed by `yarn check`. It is a
JavaScript quality gate, not a substitute for native compilation or device tests.
No Git hooks are installed.

## Structure

```text
App.tsx                        # Thin entry point
src/
  components/
    AppLogo/                   # Shared sprout logo
    AppText/                   # Themed type variants and semantic headings
    Button/                    # Primary/secondary, disabled and loading states
    KeyboardAwareButton/       # Bottom CTA with keyboard-aware safe-area padding
    TextField/                 # Labels, focus/errors and password visibility
    Screen/                    # Scrollable, keyboard-aware safe-area layout
  modules/
    app/views/                 # App entry and providers
    navigation/typings/        # Type-only route namespace
    navigation/views/          # Native-stack navigator
    auth/src/                  # Auth service, session lifecycle, Redux metadata, form hooks
    auth/views/                # Auth screens and shared layout
    auth/tests/
    recipes/
    networking/
    persistence/
  theme/                       # Shared tokens and system light/dark theme hook
    tests/
```

Mirror the reference mobile app's flat feature modules: business logic in `src/`,
screens in `views/`, and tests in `tests/`. Create these directories when they
contain real implementation rather than adding empty service/reducer stubs.
See `AGENTS.md` for project conventions.

### Installed building blocks

-   Navigation: React Navigation native + native stack, screens, safe-area context.
-   Shared client state: Redux Toolkit + React Redux for authentication metadata.
-   Persistence: OP-SQLite with SQLCipher enabled for local accounts; Keychain 11
    for local sessions and the database key. AsyncStorage remains installed but is
    not used for authentication or recipes. Recipes use owner-scoped SQLite queries.
-   Passwords: Quick Crypto's native asynchronous PBKDF2-SHA256, with Nitro Modules
    0.37 (RN 0.88+ requires Nitro 0.36+) and Quick Base64.
-   Forms: React state/hooks and plain TypeScript validation functions; no form or schema library.
-   Native UI: recipe-type picker and image-library picker.
-   Photo files: `react-native-file-access` 4.x for persistent app-private file copies
    and cleanup. SQLite stores relative photo references, not temporary picker URIs.
-   Configuration: `react-native-config`.
-   Testing: React Native Testing Library 13 with the matching React 19.3 renderer.

Dependency choices target React Native 0.89's New Architecture. In particular,
screens 4.31 supports RN 0.86+, and Keychain 11 requires RN 0.82+/React 19.1.1+.
Native dependencies are detected by the React Native CLI for iOS and Android;
this does not by itself prove successful native compilation.

Authentication is entirely local; the later online-recipe layer will use native
`fetch`. There is no backend server, Axios, Redux Saga, or
second query-state library.

## Configuration and security

No API keys, `.env` values, backend, or online account are needed for authentication.
Your existing ignored `.env` is left untouched and is not used for authentication.

-   Accounts live in `recipeapp.sqlite`, encrypted with SQLCipher. `package.json` must
    retain `"op-sqlite": { "sqlcipher": true }`; initialization fails closed if a native
    build lacks SQLCipher. Rebuild both native apps after installing these dependencies.
-   Passwords are stored only as PBKDF2-SHA256 hashes: 600,000 iterations, a random
    16-byte salt per account, and a 32-byte derived key. Native async derivation avoids
    blocking the JS thread; verification uses the library's timing-safe comparison.
-   A random database key and local session record use separate Keychain services with
    device-only, unlocked accessibility. No secrets enter Redux, AsyncStorage, source,
    logs, or environment configuration. Redux contains only auth status and user ID/email.
-   Emails are trimmed and case-normalized; passwords are not trimmed. SQLite's unique
    constraint prevents duplicate emails, including concurrent sign-up attempts. All
    user-provided SQL values are bound parameters.
-   Sessions have no timeout or token refresh. Restoration verifies the local account
    still exists. Foreground restoration re-reads secure storage. Transient storage failures
    preserve credentials and show retry/sign-out; logout never claims success if secure
    removal fails. Cancellation prevents stale results from navigating or persisting login.
-   Logout removes only the session, not the account or database encryption key. Local
    accounts can sign in again.

**Limitations:** authentication is for this app installation only, not server-side
authorization. There is no email verification, recovery, or cross-device sync. App data
deletion, uninstall, or loss of the device-only database key can make data unrecoverable.
Keychain data may survive iOS uninstall; it is not a cross-device backup strategy.
Local encryption does not defend against a compromised device or a modified application.

Tests exercise real SQLite SQL through Node's built-in SQLite and the established crypto
API through Node's crypto implementation. Native SQLCipher, Nitro crypto, and Keychain
are mocked: these tests do not prove native compilation, encryption-at-rest, or on-device
performance. On both devices: create an account offline, reject wrong passwords and
duplicate emails, sign out/in, force-close/reopen, background/foreground, then sign out
and reopen. Verify keyboard CTAs, landscape/small screens, and the native logo too.

### Recipes and networking

The signed-in collection supports add/detail/edit/delete, optional photos, ingredients,
ordered steps and type filtering from bundled `recipetypes.json`. Matching sample recipes
seed once per account; deleting them does not re-create them. All recipe content is editable.
Local pagination uses a stable creation-time/ID cursor, load-more deduplication, filter
resets, stale-result protection and explicit loading/error/retry/empty/end states.
Pull to refresh or scroll to load more; a manual load-more button is also available.

Photos are copied into persistent app-private documents storage. Replacing a photo commits
its new reference before removing the old file; failed database writes remove the new copy.
Photo files are not encrypted by SQLCipher. Failed cleanup can leave orphan files; automatic
reconciliation is not yet implemented. Logout preserves recipes and photos.

Select **Browse online recipes** in your collection to open the separate read-only
browser powered by [RecipeAPI.io](https://recipeapi.io/docs). Search by recipe name,
scroll to fetch the next page, pull to refresh, and tap a result for ingredients,
ordered instructions, timings and nutrition. Online recipes are not saved to your
local collection and require an internet connection. The documented API has no photo
field, so online cards intentionally contain no photos. Local recipe CRUD works
without an API key or connection.

The API list response is `{ data: Recipe[], links, meta }`; detail is `{ data: Recipe }`.
Pagination uses `meta.current_page` and `meta.last_page`, with 10 results per request
and ID deduplication. Runtime validation rejects malformed responses. Requests use
native `fetch`, bearer authentication, a 15-second timeout, cancellation on blur/search
changes, sanitized errors and explicit retries. No automatic retry consumes extra quota.

#### Demo-only API key risk

Direct mobile access to RecipeAPI.io using a developer-provided API key is an
**accepted risk for this demo application only**. React Native environment variables
are build configuration, not secret storage: a key supplied through `.env` and used
by the app can be extracted from the distributed application. Ignoring `.env` in Git
does not protect the key once the app is built. Extracted keys could be used by others,
consume the account's quota, or incur charges.

For a proper project or production release, **route recipe requests through our own
backend**. Keep the RecipeAPI.io key in server-side environment variables or a secret
manager, never in the mobile bundle. The backend should authenticate clients, validate
requests, and enforce rate limits; an unrestricted forwarding endpoint is not sufficient.

#### Generate your own RecipeAPI.io key

1. [Create a RecipeAPI.io account](https://recipeapi.io/register).
2. Open the [dashboard](https://recipeapi.io/dashboard) and generate your own API key.
3. Check the current plan, trial, quota, and billing terms before making requests.
4. Keep the key out of version control, screenshots, logs, and shared ZIP files.
   For demo use, prefer a separate disposable key/account and revoke the key after
   evaluation. Revocation does not undo prior usage or charges.

#### Configure the demo

Copy `.env.example` to `.env` (do not overwrite an existing `.env`) and set:

```dotenv
RECIPE_API_KEY=your_own_demo_key
```

`.env` and environment variants are ignored by Git; only the empty `.env.example`
is shared. Exclude your `.env` from handover ZIPs too. The API origin is fixed to
`https://recipeapi.io/api/v1`; the key is sent in the Authorization header, not a URL.
`react-native-config` reads this at **native build time** on iOS and Android. Rebuild
with `yarn ios` / `yarn android` after changing it; Fast Refresh or a Metro restart
alone does not update the key. For a custom environment file, set `ENVFILE` when
building. A missing key shows setup guidance when opening the online browser.

Check the provider's current quota before testing: loading pages, refreshing,
returning to the browser, and opening details each make requests. Authentication,
plan, quota and rate-limit failures show actionable messages. Integration tests use
documented response fixtures; an authenticated live response and native network
behavior must still be verified with your own key.

## UI direction

`src/theme/colorTokens.ts` defines light/dark semantic colour families: `primary`,
`secondary`, `accent`, `warning`, `negative`, `neutral`, and `success` (no duplicate
`positive` family). Families provide foreground, contrast, and surface roles;
`tokens.ts` maps them to UI roles such as `background`, `text`, and `border`, including
React Navigation's required colours. Components use these roles, not colour names
or hex values. The palette retains warm neutral backgrounds, olive primary actions,
lilac secondary surfaces, and pale yellow accents, with rounded corners and spacing. The
theme follows the system light/dark preference. Text keeps system scaling, inputs
have visible labels, and screens scroll for small displays, landscape, and the
keyboard. Login uses a top-aligned 480-point column on larger screens. Its CTA
sits outside the scrolling content in `Screen`'s footer slot, pinned to the
bottom and lifted above the keyboard by iOS keyboard avoidance or Android's
`adjustResize`. `KeyboardAwareButton` owns the bottom safe-area inset and drops
that extra inset while the keyboard is visible. Keyboard listeners are cleaned
up on unmount; disabled and loading states come from the shared `Button`.
Its compact header uses the supplied sprout logo rather than a promotional hero.
See `src/assets/images/README.md` for the asset source and release/licensing caveat.

Never include passwords, database keys, or session secrets in source files or environment
configuration. Session secrets use platform-backed secure storage, not Redux or
AsyncStorage. Local recipe queries are always scoped to the signed-in user.

## Native verification still required

The current machine has Xcode and JDK 21. CocoaPods installation succeeded for the
new SQLCipher, Nitro, Quick Crypto and Base64 dependencies; `ios/Podfile.lock` is
updated. Both apps still need native rebuilds and device testing.
An earlier Android build reached automatic installation of the missing NDK
28.2.13676358 and timed out with limited disk space. Full iOS/Android compilation
and native local-auth/device testing remain unverified.

After provisioning the tools and enough disk space, run both native builds and
exercise navigation, Activity recreation, orientation changes, and the native
picker/storage integrations as their features are added. JavaScript tests and
autolinking checks do not replace those checks.
