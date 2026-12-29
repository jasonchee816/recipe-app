import { useState } from 'react';

import { getEmailError } from './validation';
import { useAuthSubmission } from './useAuthSubmission';

type SignUpValues = { email: string; password: string; confirmPassword: string };
type SignUpErrors = Partial<Record<keyof SignUpValues, string>>;

export function validateSignUp({ email, password, confirmPassword }: SignUpValues): SignUpErrors {
    const errors: SignUpErrors = {};
    const emailError = getEmailError(email);
    if (emailError) {
        errors.email = emailError;
    }

    if (!password) {
        errors.password = 'Create a password.';
    } else if (password.length < 8) {
        errors.password = 'Use at least 8 characters.';
    }

    if (!confirmPassword) {
        errors.confirmPassword = 'Confirm your password.';
    } else if (confirmPassword !== password) {
        errors.confirmPassword = 'Passwords do not match.';
    }

    return errors;
}

export function useSignUpForm() {
    const [values, setValues] = useState<SignUpValues>({
        email: '',
        password: '',
        confirmPassword: '',
    });
    const { notice, setNotice, pending, send } = useAuthSubmission('signUp');
    const validation = validateSignUp(values);
    const isValid = Object.keys(validation).length === 0;
    const errors = {
        email: values.email ? validation.email : undefined,
        password: values.password ? validation.password : undefined,
        confirmPassword:
            values.confirmPassword && values.password ? validation.confirmPassword : undefined,
    };

    function setField(field: keyof SignUpValues, value: string) {
        setValues(current => ({ ...current, [field]: value }));
        setNotice(undefined);
    }

    function submit() {
        setNotice(undefined);

        if (!isValid) {
            return;
        }

        return send({ email: values.email.trim(), password: values.password });
    }

    return { values, errors, isValid, pending, notice, setField, submit };
}
