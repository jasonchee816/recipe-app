import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

type IconButtonProps = {
    label: string;
    icon: IconDefinition;
    color: string;
    onPress(): void;
    loading?: boolean;
    style?: StyleProp<ViewStyle>;
};

export function IconButton({ label, icon, color, onPress, loading, style }: IconButtonProps) {
    return (
        <Pressable
            accessibilityRole='button'
            accessibilityLabel={label}
            accessibilityState={{ disabled: Boolean(loading), busy: Boolean(loading) }}
            disabled={loading}
            onPress={onPress}
            style={({ pressed }) => [styles.button, style, pressed && styles.pressed]}
        >
            <View accessibilityElementsHidden importantForAccessibility='no-hide-descendants'>
                {loading ? (
                    <ActivityIndicator color={color} />
                ) : (
                    <FontAwesomeIcon icon={icon} size={24} color={color} />
                )}
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.7 },
});
