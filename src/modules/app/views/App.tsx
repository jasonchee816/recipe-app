import { StatusBar } from 'react-native';

import { AppNavigator } from '../../navigation/views/AppNavigator';
import { useAppTheme } from '../../../theme/useAppTheme';
import { AppProviders } from './AppProviders';

export default function App() {
    const theme = useAppTheme();

    return (
        <AppProviders>
            <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} />
            <AppNavigator />
        </AppProviders>
    );
}
