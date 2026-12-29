import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../../components/AppText/AppText';
import { Button } from '../../../components/Button/Button';
import { TextField } from '../../../components/TextField/TextField';
import { layout, radii, spacing } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme/useAppTheme';
import { onlineLabel } from '../src/onlineRecipeUtils';
import { useOnlineRecipes } from '../src/useOnlineRecipes';

export function OnlineRecipeListScreen({
    navigation: nav,
}: NativeStackScreenProps<navigation.RootStackParamList, 'OnlineRecipes'>) {
    const { colors } = useAppTheme();
    const insets = useSafeAreaInsets();
    const [draft, setDraft] = useState('');
    const [search, setSearch] = useState('');
    const list = useOnlineRecipes(search);
    const submit = () => {
        Keyboard.dismiss();
        setSearch(draft.trim());
    };

    return (
        <SafeAreaView
            edges={['left', 'right']}
            style={[styles.container, { backgroundColor: colors.background }]}
        >
            <FlatList
                data={list.items}
                keyExtractor={item => String(item.id)}
                contentContainerStyle={[
                    styles.content,
                    { paddingBottom: insets.bottom + spacing.lg },
                ]}
                contentInsetAdjustmentBehavior='never'
                scrollIndicatorInsets={{ bottom: insets.bottom }}
                keyboardShouldPersistTaps='handled'
                keyboardDismissMode='on-drag'
                onEndReached={list.loadMore}
                onEndReachedThreshold={0.3}
                refreshing={list.loading && list.items.length === 0}
                onRefresh={list.refresh}
                ListHeaderComponent={
                    <View style={styles.section}>
                        <AppText variant='heading'>A world of inspiration</AppText>
                        <AppText tone='muted'>
                            Browse RecipeAPI.io recipes online. These are read-only and separate
                            from your collection.
                        </AppText>
                        <TextField
                            label='Search online recipes'
                            value={draft}
                            onChangeText={setDraft}
                            maxLength={120}
                            returnKeyType='search'
                            onSubmitEditing={submit}
                        />
                        <Button label='Search' onPress={submit} />
                        {Boolean(search) && (
                            <Button
                                label='Clear search'
                                variant='secondary'
                                onPress={() => {
                                    setDraft('');
                                    setSearch('');
                                }}
                            />
                        )}
                        {!list.loading && !list.error && (
                            <AppText variant='caption'>
                                {list.total} recipes{search ? ` matching “${search}”` : ''}
                            </AppText>
                        )}
                    </View>
                }
                renderItem={({ item }) => (
                    <Pressable
                        accessibilityRole='button'
                        accessibilityLabel={`Open online recipe ${item.name}`}
                        onPress={() => nav.navigate('OnlineRecipeDetail', { id: item.id })}
                        style={({ pressed }) => [
                            styles.card,
                            { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
                        ]}
                    >
                        <AppText variant='caption' tone='primary'>
                            {[item.cuisine, item.mealType, item.difficulty]
                                .filter(Boolean)
                                .map(onlineLabel)
                                .join(' · ')}
                        </AppText>
                        <AppText variant='heading'>{item.name}</AppText>
                        {Boolean(item.description) && (
                            <AppText tone='muted' numberOfLines={3}>
                                {item.description}
                            </AppText>
                        )}
                        <AppText variant='caption'>
                            {item.ingredients.length} ingredients · {item.instructions.length} steps
                        </AppText>
                    </Pressable>
                )}
                ListEmptyComponent={
                    !list.loading && !list.error ? (
                        <View style={styles.section}>
                            <AppText variant='heading'>No recipes found</AppText>
                            <AppText tone='muted'>
                                Try a different recipe name or clear your search.
                            </AppText>
                        </View>
                    ) : undefined
                }
                ListFooterComponent={
                    <View style={styles.section}>
                        {list.loading && (
                            <ActivityIndicator
                                accessibilityLabel='Loading online recipes'
                                color={colors.primary}
                            />
                        )}
                        {list.error && (
                            <>
                                <AppText tone='negative' accessibilityRole='alert'>
                                    {list.error}
                                </AppText>
                                <Button label='Try again' onPress={list.retry} />
                            </>
                        )}
                        {!list.loading && !list.error && list.hasMore && (
                            <Button
                                label='Load more online recipes'
                                variant='secondary'
                                onPress={list.loadMore}
                            />
                        )}
                        {!list.loading && !list.error && !list.hasMore && list.items.length > 0 && (
                            <AppText tone='muted'>You’ve reached the end.</AppText>
                        )}
                    </View>
                }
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
    section: { gap: spacing.md, paddingVertical: spacing.md },
    card: { borderRadius: radii.card, padding: spacing.lg, gap: spacing.sm },
});
