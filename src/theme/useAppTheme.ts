import { DarkTheme, DefaultTheme } from '@react-navigation/native';
import { useColorScheme } from 'react-native';

import { darkColors, lightColors } from './tokens';

const lightTheme = { ...DefaultTheme, colors: lightColors };
const darkTheme = { ...DarkTheme, colors: darkColors };

export function useAppTheme() {
    return useColorScheme() === 'dark' ? darkTheme : lightTheme;
}
