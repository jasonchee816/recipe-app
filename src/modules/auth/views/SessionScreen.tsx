import { ActivityIndicator } from 'react-native';

import { AppText } from '../../../components/AppText/AppText';
import { Button } from '../../../components/Button/Button';
import { Screen } from '../../../components/Screen/Screen';
import { useAuth } from '../src/useAuth';
import { useSignOut } from '../src/useSignOut';

export function SessionScreen() {
    const auth = useAuth();
    const logout = useSignOut();
    return (
        <Screen>
            <AppText variant='title'>RecipeApp</AppText>
            {auth.status === 'restoring' ? (
                <>
                    <ActivityIndicator accessibilityLabel='Restoring your session' />
                    <AppText>Restoring your session…</AppText>
                </>
            ) : (
                <>
                    <AppText accessibilityRole='alert'>{logout.error ?? auth.notice}</AppText>
                    <Button
                        label='Try again'
                        disabled={logout.pending}
                        onPress={() => auth.retry()}
                    />
                    <Button label='Sign out' loading={logout.pending} onPress={logout.signOut} />
                </>
            )}
        </Screen>
    );
}
