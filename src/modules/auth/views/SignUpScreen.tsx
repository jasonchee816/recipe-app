import { useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRef } from 'react';
import { Keyboard, StyleSheet, type TextInputInstance } from 'react-native';

import { AppText } from '../../../components/AppText/AppText';
import { TextField } from '../../../components/TextField/TextField';
import { useSignUpForm } from '../src/useSignUpForm';
import { AuthScreenLayout } from './AuthScreenLayout';

type SignUpScreenProps = NativeStackScreenProps<navigation.RootStackParamList, 'SignUp'>;

export function SignUpScreen() {
    const navigation = useNavigation<SignUpScreenProps['navigation']>();
    const form = useSignUpForm();
    const passwordRef = useRef<TextInputInstance>(null);
    const confirmPasswordRef = useRef<TextInputInstance>(null);

    return (
        <AuthScreenLayout
            title='Create your account'
            description='Make room for your favourite recipes.'
            submitLabel='Create account'
            canSubmit={form.isValid}
            pending={form.pending}
            onSubmit={form.submit}
            notice={form.notice}
        >
            <TextField
                label='Email address'
                editable={!form.pending}
                placeholder='you@example.com'
                value={form.values.email}
                onChangeText={value => form.setField('email', value)}
                error={form.errors.email}
                autoCapitalize='none'
                autoCorrect={false}
                keyboardType='email-address'
                autoComplete='email'
                textContentType='username'
                returnKeyType='next'
                submitBehavior='submit'
                onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <TextField
                ref={passwordRef}
                label='Password'
                editable={!form.pending}
                placeholder='Create a password'
                value={form.values.password}
                onChangeText={value => form.setField('password', value)}
                error={form.errors.password}
                accessibilityHint='Use at least 8 characters.'
                secureTextEntry
                autoCapitalize='none'
                autoCorrect={false}
                autoComplete='new-password'
                textContentType='newPassword'
                returnKeyType='next'
                submitBehavior='submit'
                onSubmitEditing={() => confirmPasswordRef.current?.focus()}
            />
            <AppText variant='caption' tone='muted'>
                Use at least 8 characters.
            </AppText>
            <TextField
                ref={confirmPasswordRef}
                label='Confirm password'
                editable={!form.pending}
                placeholder='Re-enter your password'
                value={form.values.confirmPassword}
                onChangeText={value => form.setField('confirmPassword', value)}
                error={form.errors.confirmPassword}
                secureTextEntry
                autoCapitalize='none'
                autoCorrect={false}
                autoComplete='new-password'
                textContentType='newPassword'
                returnKeyType='go'
                onSubmitEditing={form.submit}
            />
            <AppText variant='caption' tone='muted'>
                Accounts are saved on this device only. There is no email verification, password
                recovery or cross-device sync.
            </AppText>
            <AppText tone='muted' style={styles.footer}>
                {'Already have an account? '}
                <AppText
                    tone='primary'
                    accessibilityRole='link'
                    disabled={form.pending}
                    accessibilityState={{ disabled: form.pending }}
                    style={styles.signInLink}
                    onPress={() => {
                        Keyboard.dismiss();
                        navigation.goBack();
                    }}
                >
                    Sign in
                </AppText>
            </AppText>
        </AuthScreenLayout>
    );
}

const styles = StyleSheet.create({
    footer: { textAlign: 'center' },
    signInLink: { fontWeight: '700', textDecorationLine: 'underline' },
});
