import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRef } from 'react';
import { Keyboard, StyleSheet, type TextInputInstance } from 'react-native';

import { AppText } from '../../../components/AppText/AppText';
import { TextField } from '../../../components/TextField/TextField';
import { useLoginForm } from '../src/useLoginForm';
import { AuthScreenLayout } from './AuthScreenLayout';

type LoginScreenProps = NativeStackScreenProps<navigation.RootStackParamList, 'Login'>;

export function LoginScreen({ navigation }: LoginScreenProps) {
    const form = useLoginForm();
    const passwordRef = useRef<TextInputInstance>(null);

    return (
        <AuthScreenLayout
            title='Welcome back'
            description='Your next favourite meal starts here.'
            submitLabel='Sign in'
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
                placeholder='Enter your password'
                value={form.values.password}
                onChangeText={value => form.setField('password', value)}
                error={form.errors.password}
                secureTextEntry
                autoCapitalize='none'
                autoCorrect={false}
                autoComplete='current-password'
                textContentType='password'
                returnKeyType='go'
                onSubmitEditing={form.submit}
            />
            <AppText variant='caption' tone='muted' style={styles.footer}>
                A home for your tried, tested &amp; loved recipes.
            </AppText>
            <AppText tone='muted' style={styles.footer}>
                {"Don't have an account? "}
                <AppText
                    tone='primary'
                    accessibilityRole='link'
                    disabled={form.pending}
                    accessibilityState={{ disabled: form.pending }}
                    style={styles.signUpLink}
                    onPress={() => {
                        Keyboard.dismiss();
                        navigation.navigate('SignUp');
                    }}
                >
                    Sign up
                </AppText>
            </AppText>
        </AuthScreenLayout>
    );
}

const styles = StyleSheet.create({
    footer: { textAlign: 'center' },
    signUpLink: { fontWeight: '700', textDecorationLine: 'underline' },
});
