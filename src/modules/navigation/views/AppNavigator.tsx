import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { LoginScreen } from '../../auth/views/LoginScreen';
import { SignUpScreen } from '../../auth/views/SignUpScreen';
import { useAppTheme } from '../../../theme/useAppTheme';
import { useAuth } from '../../auth/src/useAuth';
import { SessionScreen } from '../../auth/views/SessionScreen';
import { RecipeListScreen } from '../../recipes/views/RecipeListScreen';
import { RecipeDetailScreen } from '../../recipes/views/RecipeDetailScreen';
import { RecipeFormScreen } from '../../recipes/views/RecipeFormScreen';
import { OnlineRecipeListScreen } from '../../onlineRecipes/views/OnlineRecipeListScreen';
import { OnlineRecipeDetailScreen } from '../../onlineRecipes/views/OnlineRecipeDetailScreen';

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
                    <Stack.Group
                        navigationKey={`signedIn-${auth.user?.id}`}
                        screenOptions={{
                            headerShown: true,
                            headerBackButtonDisplayMode: 'minimal',
                            headerTintColor: theme.colors.primary,
                            headerStyle: { backgroundColor: theme.colors.background },
                            headerShadowVisible: false,
                        }}
                    >
                        <Stack.Screen
                            name='Recipes'
                            component={RecipeListScreen}
                            options={{ title: 'Recipes' }}
                        />
                        <Stack.Screen
                            name='RecipeDetail'
                            component={RecipeDetailScreen}
                            options={{ title: 'Recipe' }}
                        />
                        <Stack.Screen
                            name='OnlineRecipes'
                            component={OnlineRecipeListScreen}
                            options={{ title: 'Browse online' }}
                        />
                        <Stack.Screen
                            name='OnlineRecipeDetail'
                            component={OnlineRecipeDetailScreen}
                            options={{ title: 'Online recipe' }}
                        />
                        <Stack.Screen
                            name='RecipeForm'
                            component={RecipeFormScreen}
                            options={({ route }) => ({
                                title: route.params.id ? 'Edit recipe' : 'Add recipe',
                            })}
                        />
                    </Stack.Group>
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
