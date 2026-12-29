# Persistence module

-   `EncryptedDatabase.ts`: one app-process OP-SQLite connection using SQLCipher.
    A random database key is saved to a dedicated device-only Keychain service before
    opening the file. Initialization checks SQLCipher is present, creates the account
    and recipe schemas idempotently, closes failed connections and allows retries. The shared
    connection intentionally lives for the process, not an individual screen lifecycle.
-   `SQLiteAccountRepository.ts`: bound queries for account lookup and insertion.
    The schema's unique email constraint handles races. Password records contain only
    a salt, derived hash and work factor; no plaintext password or session secret.
-   `KeychainSessionStorage.ts`: validated, versioned local sessions with secure
    read/write/removal and sanitized errors. Corrupted records are surfaced instead
    of silently overwritten.

Sessions and database keys use separate services. Logout deletes the session only,
keeping accounts available for later login. Key loss can make encrypted data
unrecoverable. Device-local storage is not multi-device sync or a recovery system.
Passwords, session IDs and encryption keys never enter Redux or AsyncStorage.

Tests use real Node SQLite for query correctness and mock native encryption and
Keychain. Verify SQLCipher encryption and device-only secure storage on actual native
builds. `package.json` enables SQLCipher; changing it requires a full native rebuild.

`SQLiteRecipeRepository.ts` persists owner-scoped recipes and uses keyset pagination
rather than loading the whole collection. `recipeSchema.ts` creates recipe tables,
pagination indexes and a per-account sample-seeding marker. Seeds are transactional.

`react-native-file-access` 4.x is installed for copying picker photos into persistent
app-private storage and removing replaced/deleted files. The iOS Podfile excludes
its unused disk-space/timestamp APIs with `$RNFANoPrivacyAPI = true`.
`RecipePhotoStorage.ts` copies files into app-private documents storage and resolves
relative references from SQLite. Separate photo files are not encrypted by SQLCipher.
Failed post-commit cleanup can leave orphans; reconciliation remains a follow-up.
