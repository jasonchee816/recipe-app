import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { faPlus, faRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import { useCallback, useLayoutEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../../components/AppText/AppText';
import { Button } from '../../../components/Button/Button';
import { IconButton } from '../../../components/IconButton/IconButton';
import { layout, radii, spacing } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme/useAppTheme';
import { useAuth } from '../../auth/src/useAuth';
import { useSignOut } from '../../auth/src/useSignOut';
import { recipePhotos } from '../src/dependencies';
import { recipeTypeLabel } from '../src/recipeUtils';
import { useRecipeList } from '../src/useRecipeList';
import { RecipePhoto } from './RecipePhoto';
import { RecipeTypePicker } from './RecipeTypePicker';

const floatingButtonSize = 56;

export function RecipeListScreen({
    navigation: nav,
}: NativeStackScreenProps<navigation.RootStackParamList, 'Recipes'>) {
    const { colors } = useAppTheme();
    const auth = useAuth();
    const logout = useSignOut();
    const insets = useSafeAreaInsets();
    const [typeId, setTypeId] = useState('');
    const list = useRecipeList(auth.user?.id ?? '', typeId);

    const headerRight = useCallback(
        () => (
            <IconButton
                label='Sign out'
                icon={faRightFromBracket}
                color={colors.primary}
                loading={logout.pending}
                onPress={logout.signOut}
            />
        ),
        [colors.primary, logout.pending, logout.signOut],
    );

    useLayoutEffect(() => {
        nav.setOptions({ headerRight });
    }, [nav, headerRight]);

    return (
        <SafeAreaView
            edges={['left', 'right']}
            style={[styles.container, { backgroundColor: colors.background }]}
        >
            <FlatList
                data={list.items}
                keyExtractor={item => item.id}
                style={styles.container}
                contentContainerStyle={[
                    styles.content,
                    { paddingBottom: insets.bottom + floatingButtonSize + spacing.lg * 2 },
                ]}
                contentInsetAdjustmentBehavior='never'
                scrollIndicatorInsets={{ bottom: insets.bottom }}
                onEndReached={list.loadMore}
                onEndReachedThreshold={0.3}
                refreshing={list.loading && list.items.length === 0}
                onRefresh={list.refresh}
                ListHeaderComponent={
                    <View style={styles.header}>
                        <AppText variant='heading'>Your recipe collection</AppText>
                        <AppText tone='muted'>
                            A little inspiration for your next homemade meal.
                        </AppText>
                        <AppText variant='caption'>
                            Signed in{auth.user?.email ? ` as ${auth.user.email}` : ''}.
                        </AppText>
                        {(logout.error || auth.notice) && (
                            <AppText tone='negative' accessibilityRole='alert'>
                                {logout.error ?? auth.notice}
                            </AppText>
                        )}
                        <RecipeTypePicker value={typeId} onChange={setTypeId} all />
                        <Button
                            label='Browse online recipes'
                            variant='secondary'
                            onPress={() => nav.navigate('OnlineRecipes')}
                        />
                    </View>
                }
                renderItem={({ item }) => (
                    <Pressable
                        accessibilityRole='button'
                        accessibilityLabel={`Open ${item.title}`}
                        onPress={() => nav.navigate('RecipeDetail', { id: item.id })}
                        style={({ pressed }) => [
                            styles.card,
                            { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
                        ]}
                    >
                        <RecipePhoto
                            uri={item.photo ? recipePhotos.uri(item.photo) : null}
                            title={item.title}
                        />
                        <View style={styles.cardText}>
                            <AppText tone='primary' variant='caption'>
                                {recipeTypeLabel(item.typeId)}
                            </AppText>
                            <AppText variant='heading'>{item.title}</AppText>
                            {Boolean(item.description) && (
                                <AppText tone='muted' numberOfLines={2}>
                                    {item.description}
                                </AppText>
                            )}
                            <AppText tone='muted' variant='caption'>
                                {item.ingredients.length} ingredients · {item.steps.length} steps
                            </AppText>
                        </View>
                    </Pressable>
                )}
                ListEmptyComponent={
                    !list.loading && !list.error ? (
                        <View style={styles.message}>
                            <AppText variant='heading'>Something delicious starts here</AppText>
                            <AppText tone='muted'>
                                No recipes in this collection yet. Add one to make it your own.
                            </AppText>
                        </View>
                    ) : undefined
                }
                ListFooterComponent={
                    <View style={styles.message}>
                        {list.loading && (
                            <ActivityIndicator
                                accessibilityLabel='Loading recipes'
                                color={colors.primary}
                            />
                        )}
                        {list.error && (
                            <>
                                <AppText accessibilityRole='alert' tone='negative'>
                                    {list.error}
                                </AppText>
                                <Button label='Try again' onPress={list.retry} />
                            </>
                        )}
                        {!list.loading && !list.error && list.hasMore && (
                            <Button
                                label='Load more recipes'
                                variant='secondary'
                                onPress={list.loadMore}
                            />
                        )}
                        {!list.loading && !list.error && !list.hasMore && list.items.length > 0 && (
                            <AppText tone='muted'>You’re all caught up.</AppText>
                        )}
                    </View>
                }
            />
            <IconButton
                label='Add recipe'
                icon={faPlus}
                color={colors.onPrimary}
                onPress={() => nav.navigate('RecipeForm', {})}
                style={[
                    styles.floatingButton,
                    { backgroundColor: colors.primary, bottom: insets.bottom + spacing.lg },
                ]}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: {
        width: '100%',
        maxWidth: layout.contentMaxWidth,
        alignSelf: 'center',
        padding: spacing.lg,
        gap: spacing.md,
        flexGrow: 1,
    },
    header: { gap: spacing.md, marginBottom: spacing.md },
    floatingButton: {
        position: 'absolute',
        right: spacing.lg,
        width: floatingButtonSize,
        height: floatingButtonSize,
        borderRadius: radii.pill,
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
    },
    card: { borderRadius: radii.card, padding: spacing.sm, gap: spacing.md },
    cardText: { paddingHorizontal: spacing.sm, paddingBottom: spacing.md, gap: spacing.sm },
    message: { paddingVertical: spacing.lg, gap: spacing.md },
});
