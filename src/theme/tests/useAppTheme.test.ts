import { renderHook } from '@testing-library/react-native';
import { useColorScheme } from 'react-native';

import { useAppTheme } from '../useAppTheme';
import { darkColors, lightColors } from '../tokens';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
    __esModule: true,
    default: jest.fn(),
}));

const mockUseColorScheme = jest.mocked(useColorScheme);

test.each(['light', 'dark', null] as const)('supports the %s system theme', scheme => {
    mockUseColorScheme.mockReturnValue(scheme);

    const { result } = renderHook(() => useAppTheme());

    expect(result.current.dark).toBe(scheme === 'dark');
    expect(result.current.colors).toEqual(scheme === 'dark' ? darkColors : lightColors);
});
