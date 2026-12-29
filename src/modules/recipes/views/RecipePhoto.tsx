import { useState } from 'react';
import { Image, Linking, StyleSheet, View } from 'react-native';

import { AppText } from '../../../components/AppText/AppText';
import { radii, spacing } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme/useAppTheme';
import { bundledPhotoSource } from '../data/bundledPhotos';

export function RecipePhoto({ uri, title }: { uri: string | null; title: string }) {
    const { colors } = useAppTheme();
    const [failedUri, setFailedUri] = useState<string>();
    if (!uri || failedUri === uri) {
        return (
            <View style={[styles.placeholder, { backgroundColor: colors.secondarySurface }]}>
                <AppText tone='primary' variant='heading'>
                    {uri ? 'Photo unavailable' : 'Made with love'}
                </AppText>
            </View>
        );
    }
    return (
        <View style={styles.photo}>
            <View testID='recipe-photo-frame' style={styles.frame}>
                <Image
                    source={bundledPhotoSource(uri) ?? { uri }}
                    accessibilityLabel={`Photo of ${title}`}
                    resizeMode='cover'
                    style={styles.image}
                    onError={() => setFailedUri(uri)}
                />
            </View>
            {uri === 'bundled:peanut-butter-toast' && (
                <AppText variant='caption' tone='muted'>
                    Photo:{' '}
                    <AppText
                        variant='caption'
                        tone='primary'
                        accessibilityRole='link'
                        onPress={() => {
                            Linking.openURL(
                                'https://commons.wikimedia.org/wiki/File:Peanut_ButterToast_(32136852453).jpg',
                            ).catch(() => undefined);
                        }}
                    >
                        NIAID
                    </AppText>
                    {' · '}
                    <AppText
                        variant='caption'
                        tone='primary'
                        accessibilityRole='link'
                        onPress={() => {
                            Linking.openURL('https://creativecommons.org/licenses/by/2.0/').catch(
                                () => undefined,
                            );
                        }}
                    >
                        CC BY 2.0
                    </AppText>
                    {' · resized, cropped to fit'}
                </AppText>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    photo: { width: '100%', gap: spacing.xs },
    frame: {
        width: '100%',
        aspectRatio: 1.7,
        borderRadius: radii.card,
        overflow: 'hidden',
    },
    // Override bundled source dimensions; only the frame controls layout size.
    image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
    placeholder: {
        minHeight: 144,
        padding: spacing.lg,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: radii.card,
    },
});
