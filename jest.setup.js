import mockSafeAreaContext from 'react-native-safe-area-context/jest/mock';

jest.mock('react-native-safe-area-context', () => mockSafeAreaContext);

// Tests never read developer keys or call the live provider.
jest.mock('react-native-config', () => ({ __esModule: true, default: { RECIPE_API_KEY: '' } }));

jest.mock('@op-engineering/op-sqlite', () => ({ open: jest.fn() }));

jest.mock('react-native-file-access', () => ({
    Dirs: { DocumentDir: '/app/documents' },
    FileSystem: {
        mkdir: jest.fn().mockResolvedValue(undefined),
        cp: jest.fn().mockResolvedValue(undefined),
        exists: jest.fn().mockResolvedValue(true),
        unlink: jest.fn().mockResolvedValue(undefined),
    },
}));

jest.mock('react-native-image-picker', () => ({
    launchImageLibrary: jest.fn().mockResolvedValue({ didCancel: true }),
}));

// Test the established crypto API with Node's implementation, not native Nitro bindings.
jest.mock('react-native-quick-crypto', () => ({
    __esModule: true,
    default: require('node:crypto'),
    Buffer: require('node:buffer').Buffer,
}));

jest.mock('react-native-keychain', () => ({
    ACCESSIBLE: { WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WhenUnlockedThisDeviceOnly' },
    getGenericPassword: jest.fn(),
    setGenericPassword: jest.fn(),
    resetGenericPassword: jest.fn(),
}));

beforeEach(() => {
    const keychain = require('react-native-keychain');
    keychain.getGenericPassword.mockReset().mockResolvedValue(false);
    keychain.setGenericPassword.mockReset().mockResolvedValue({ service: 'test' });
    keychain.resetGenericPassword.mockReset().mockResolvedValue(true);
});
