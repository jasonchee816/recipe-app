export const recipeSchema = [
    `CREATE TABLE IF NOT EXISTS recipes (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        type_id TEXT NOT NULL,
        ingredients TEXT NOT NULL,
        steps TEXT NOT NULL,
        photo TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
    )`,
    'CREATE INDEX IF NOT EXISTS recipes_user_page ON recipes(user_id, created_at DESC, id DESC)',
    'CREATE INDEX IF NOT EXISTS recipes_user_type_page ON recipes(user_id, type_id, created_at DESC, id DESC)',
    `CREATE TABLE IF NOT EXISTS recipe_seeds (
        user_id TEXT PRIMARY KEY NOT NULL REFERENCES accounts(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS recipe_sample_photos (
        user_id TEXT PRIMARY KEY NOT NULL REFERENCES accounts(id) ON DELETE CASCADE
    )`,
];
