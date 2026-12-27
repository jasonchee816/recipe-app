module.exports = {
    root: true,
    extends: '@react-native',
    overrides: [
        {
            files: ['jest.setup.js'],
            env: { jest: true },
        },
        {
            files: ['*.ts', '*.tsx'],
            rules: {
                '@typescript-eslint/no-explicit-any': 'error',
                '@typescript-eslint/consistent-type-imports': 'error',
            },
        },
    ],
    rules: {
        'react-hooks/rules-of-hooks': 'error',
        'react-hooks/exhaustive-deps': 'error',
        'no-console': ['error', { allow: ['warn', 'error'] }],
        'no-duplicate-imports': 'error',
    },
};
