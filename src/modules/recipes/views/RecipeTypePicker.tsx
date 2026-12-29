import { Picker } from '@react-native-picker/picker';
import { faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '../../../components/AppText/AppText';
import { Button } from '../../../components/Button/Button';
import { radii, spacing } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme/useAppTheme';
import { recipeTypes } from '../src/recipeUtils';

type RecipeTypePickerProps = {
    value: string;
    onChange(value: string): void;
    all?: boolean;
    disabled?: boolean;
};

export function RecipeTypePicker({ value, onChange, all, disabled }: RecipeTypePickerProps) {
    const { colors } = useAppTheme();
    const label = all ? 'Filter by recipe type' : 'Recipe type';
    const [visible, setVisible] = useState(false);
    const [draft, setDraft] = useState(value);
    const selectedLabel =
        all && value === ''
            ? 'All recipes'
            : recipeTypes.find(type => type.id === value)?.label ?? 'Choose recipe type';

    function open() {
        Keyboard.dismiss();
        setDraft(value);
        setVisible(true);
    }

    function cancel() {
        setVisible(false);
    }

    function apply() {
        onChange(draft);
        setVisible(false);
    }

    return (
        <View style={styles.container}>
            <AppText variant='label'>{label}</AppText>
            <Pressable
                accessibilityRole='button'
                accessibilityLabel={label}
                accessibilityValue={{ text: selectedLabel }}
                accessibilityHint='Opens the recipe type picker'
                accessibilityState={{ disabled: Boolean(disabled), expanded: visible }}
                disabled={disabled}
                onPress={open}
                style={({ pressed }) => [
                    styles.chip,
                    { backgroundColor: colors.secondarySurface },
                    (pressed || disabled) && styles.dimmed,
                ]}
            >
                <AppText
                    variant='label'
                    style={[styles.chipLabel, { color: colors.onSecondarySurface }]}
                >
                    {selectedLabel}
                </AppText>
                <View accessibilityElementsHidden importantForAccessibility='no-hide-descendants'>
                    <FontAwesomeIcon
                        icon={faChevronDown}
                        size={14}
                        color={colors.onSecondarySurface}
                    />
                </View>
            </Pressable>
            <Modal visible={visible} transparent animationType='fade' onRequestClose={cancel}>
                <Pressable
                    style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: colors.text },
                        styles.backdrop,
                    ]}
                    onPress={cancel}
                    accessible={false}
                    importantForAccessibility='no-hide-descendants'
                />
                <SafeAreaView
                    edges={['top', 'left', 'right']}
                    style={styles.modal}
                    pointerEvents='box-none'
                >
                    <ScrollView
                        accessibilityViewIsModal
                        style={[styles.sheet, { backgroundColor: colors.card }]}
                        keyboardShouldPersistTaps='handled'
                    >
                        <SafeAreaView edges={['bottom']} style={styles.sheetContent}>
                            <AppText variant='heading'>{label}</AppText>
                            <Picker
                                accessibilityLabel={`${label} picker`}
                                selectedValue={draft}
                                onValueChange={setDraft}
                                enabled={!disabled}
                                mode='dropdown'
                                dropdownIconColor={colors.primary}
                                style={{ color: colors.text }}
                            >
                                {all && (
                                    <Picker.Item label='All recipes' value='' color={colors.text} />
                                )}
                                {recipeTypes.map(type => (
                                    <Picker.Item
                                        key={type.id}
                                        label={type.label}
                                        value={type.id}
                                        color={colors.text}
                                    />
                                ))}
                            </Picker>
                            <Button label='Apply' onPress={apply} disabled={disabled} />
                            <Button label='Cancel' variant='secondary' onPress={cancel} />
                        </SafeAreaView>
                    </ScrollView>
                </SafeAreaView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { gap: spacing.sm },
    chip: {
        alignSelf: 'flex-start',
        maxWidth: '100%',
        minHeight: 48,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radii.pill,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    chipLabel: { flexShrink: 1 },
    dimmed: { opacity: 0.6 },
    backdrop: { opacity: 0.4 },
    modal: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
    sheet: {
        flexGrow: 0,
        flexShrink: 1,
        width: '100%',
        borderTopLeftRadius: radii.card,
        borderTopRightRadius: radii.card,
        overflow: 'hidden',
    },
    sheetContent: { padding: spacing.lg, gap: spacing.md },
});
