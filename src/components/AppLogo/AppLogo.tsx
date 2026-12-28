import { Image, StyleSheet } from 'react-native';

export function AppLogo() {
    return (
        <Image
            accessible
            source={require('../../assets/images/sprout-logo.webp')}
            accessibilityRole='image'
            accessibilityLabel='RecipeApp logo'
            resizeMode='contain'
            style={styles.logo}
        />
    );
}

const styles = StyleSheet.create({
    logo: { width: 64, height: 64 },
});
