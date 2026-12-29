import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { LoginScreen } from '../../auth/views/LoginScreen';
import { SignUpScreen } from '../../auth/views/SignUpScreen';
import { useAppTheme } from '../../../theme/useAppTheme';
import { useAuth } from '../../auth/src/useAuth';
import { SessionScreen } from '../../auth/views/SessionScreen';
import { WelcomeScreen } from '../../app/views/WelcomeScreen';

const Stack = createNativeStackNavigator<navigation.RootStackParamList>();

export function AppNavigator() {
    const theme = useAppTheme();
    const auth = useAuth();

    if (auth.status === 'restoring' || auth.status === 'unavailable') {
        return <SessionScreen />;
    }

    return (
        <NavigationContainer theme={theme}>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                {auth.status === 'signedIn' ? (
                    <Stack.Screen name='Welcome' component={WelcomeScreen} />
                ) : (
                    <Stack.Group navigationKey='signedOut'>
                        <Stack.Screen name='Login' component={LoginScreen} />
                        <Stack.Screen
                            name='SignUp'
                            component={SignUpScreen}
                            options={{
                                headerShown: true,
                                title: '',
                                headerBackButtonDisplayMode: 'minimal',
                                headerTintColor: theme.colors.primary,
                                headerStyle: { backgroundColor: theme.colors.background },
                                headerShadowVisible: false,
                            }}
                        />
                    </Stack.Group>
                )}
            </Stack.Navigator>
        </NavigationContainer>
    );
}
