module.exports = {
    preset: '@react-native/jest-preset',
    setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
    testPathIgnorePatterns: ['/node_modules/', '/ios/', '/android/', '/vendor/'],
    transformIgnorePatterns: [
        'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|@fortawesome/react-native-fontawesome|react-native-svg|react-native-safe-area-context|react-native-screens|react-redux|@reduxjs/toolkit|redux|redux-thunk|immer|reselect)/)',
    ],
    collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.d.ts', '!src/**/tests/**'],
};
