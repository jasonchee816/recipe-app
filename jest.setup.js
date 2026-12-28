import mockSafeAreaContext from 'react-native-safe-area-context/jest/mock';

jest.mock('react-native-safe-area-context', () => mockSafeAreaContext);

jest.mock('@op-engineering/op-sqlite', () => ({ open: jest.fn() }));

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
