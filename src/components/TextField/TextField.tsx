import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { useId, useState, type Ref } from 'react';
import {
    Pressable,
    StyleSheet,
    TextInput,
    View,
    type TextInputInstance,
    type TextInputProps,
} from 'react-native';

import { radii, spacing } from '../../theme/tokens';
import { useAppTheme } from '../../theme/useAppTheme';
import { AppText } from '../AppText/AppText';

type TextFieldProps = TextInputProps & {
    label: string;
    error?: string;
    ref?: Ref<TextInputInstance>;
};

export function TextField({
    label,
    error,
    ref,
    secureTextEntry = false,
    editable = true,
    style,
    onFocus,
    onBlur,
    ...props
}: TextFieldProps) {
    const { colors } = useAppTheme();
    const labelId = useId();
    const [focused, setFocused] = useState(false);
    const [passwordVisible, setPasswordVisible] = useState(false);

    return (
        <View style={styles.container}>
            <AppText nativeID={labelId} variant='label'>
                {label}
            </AppText>
            <View
                style={[
                    styles.field,
                    {
                        backgroundColor: colors.card,
                        borderColor: error
                            ? colors.negative
                            : focused
                            ? colors.primary
                            : colors.border,
                    },
                    !editable && styles.disabled,
                ]}
            >
                <TextInput
                    {...props}
                    ref={ref}
                    accessibilityLabel={props.accessibilityLabel ?? label}
                    accessibilityLabelledBy={labelId}
                    accessibilityHint={error ?? props.accessibilityHint}
                    editable={editable}
                    placeholderTextColor={colors.muted}
                    selectionColor={colors.primary}
                    secureTextEntry={secureTextEntry && !passwordVisible}
                    onFocus={event => {
                        setFocused(true);
                        onFocus?.(event);
                    }}
                    onBlur={event => {
                        setFocused(false);
                        onBlur?.(event);
                    }}
                    style={[styles.input, { color: colors.text }, style]}
                />
                {secureTextEntry && (
                    <Pressable
                        accessibilityRole='button'
                        accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
                        accessibilityState={{ disabled: !editable }}
                        disabled={!editable}
                        onPress={() => setPasswordVisible(visible => !visible)}
                        style={({ pressed }) => [
                            styles.visibilityButton,
                            pressed && styles.visibilityButtonPressed,
                        ]}
                    >
                        <View
                            accessible={false}
                            accessibilityElementsHidden
                            importantForAccessibility='no-hide-descendants'
                        >
                            <FontAwesomeIcon
                                icon={passwordVisible ? faEyeSlash : faEye}
                                size={20}
                                color={colors.primary}
                            />
                        </View>
                    </Pressable>
                )}
            </View>
            {error && (
                <AppText tone='negative' variant='caption' accessibilityLiveRegion='polite'>
                    {error}
                </AppText>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    disabled: { opacity: 0.6 },
    container: { gap: spacing.sm },
    field: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderRadius: radii.input,
    },
    input: {
        flex: 1,
        minWidth: 0,
        minHeight: 56,
        fontSize: 16,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
    },
    visibilityButton: {
        minWidth: 48,
        minHeight: 48,
        paddingHorizontal: spacing.sm,
        justifyContent: 'center',
        alignItems: 'center',
    },
    visibilityButtonPressed: { opacity: 0.6 },
});
