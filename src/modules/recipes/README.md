# Recipes module

User-scoped offline recipe collection backed by encrypted SQLite, with photos
copied into persistent app-private files. Logout preserves both recipes and photos.

-   `typings/index.ts`: type-only `recipes` namespace for data and repository/service contracts.
-   `src/`: recipe service, validation, dependencies, and lifecycle/form/pagination hooks.
-   `views/`: listing, detail, and shared add/edit form.
-   `data/`: bundled `recipetypes.json` and sample recipes covering each type. No external
    assignment JSON was present, so the initial types are breakfast, lunch, dinner,
    dessert and snack. Drinks is intentionally unseeded for testing the empty state.
    Samples use offline bundled photographs; sources and licenses
    are recorded in `src/assets/images/recipes/README.md`.
-   `tests/`: filtering, validation, persistence, CRUD, and screen behavior.

`persistence/src/SQLiteRecipeRepository.ts` uses bound SQL and scopes every read,
update and deletion by owner ID. Samples and their per-user completion marker are
seeded in one transaction. Deleting samples does not cause them to be re-created.
A separate transactional, per-user photo update upgrades existing untouched samples
only (matching all original content, no photo, and unchanged edit timestamp).
Edited recipes and deleted samples are left alone. The marker prevents later
refreshes from restoring a removed photo.

The local `FlatList` uses keyset pagination (creation time, then ID), a 12-item page,
type filtering, pull-to-refresh, automatic load-more and an accessible manual
load-more button. Focus/filter changes reset pages. Request generations ignore
stale completions; duplicate load-more calls are blocked and IDs are deduplicated.
Loading, empty, error/retry and end-of-results states are explicit.
Sign out is an accessible exit icon in the native navigation header. The add action
is a floating plus button at the bottom right, above the bottom safe-area inset.
The list draws behind the home-indicator area; bottom content padding lets the
last item scroll clear of both the floating action and the system inset.

All recipe content is editable: name, description, type, ingredients, ordered steps
and optional photo. Ingredients/steps use one line per item.
Recipe-type fields and the collection filter display a chip that opens a modal
picker anchored to the bottom, with rounded top corners and bottom safe-area spacing.
Apply commits the draft choice; Cancel, backdrop dismissal and Android
back dismiss without changing the selected type. The modal scrolls on small screens.

System photo-library selection needs no camera permission. Replacement copies the new file, commits
SQLite, then deletes the old file; failed writes clean up the new copy. Database
records keep relative references, resolved against the current app documents path.
Sample photos instead store allowlisted `bundled:` references resolved to static
Metro assets. They can be replaced or removed like personal photos, but cleanup
never deletes a bundled asset or affects another user's sample.
Files are app-private but not encrypted by SQLCipher. Failed post-commit cleanup
can leave an orphan file; startup reconciliation is not implemented yet.

Shared authentication metadata stays in Redux; recipe pages and form state are
local to their owning hooks. Screens do not access SQLite, fetch, or the filesystem.

Online discovery/pagination remains pending selection of an API suitable for a
public mobile client. Native device verification of storage, the picker and layout
is still required; Node SQLite and mocked native modules only verify JS behavior.
