import { useState } from 'react';

import { getEmailError } from './validation';
import { useAuthSubmission } from './useAuthSubmission';

type LoginValues = { email: string; password: string };
type LoginErrors = Partial<Record<keyof LoginValues, string>>;

export function validateLogin({ email, password }: LoginValues): LoginErrors {
    const errors: LoginErrors = {};

    const emailError = getEmailError(email);
    if (emailError) {
        errors.email = emailError;
    }

    // Login must accept existing passwords without imposing signup rules.
    if (!password) {
        errors.password = 'Enter your password.';
    }

    return errors;
}

export function useLoginForm() {
    const [values, setValues] = useState<LoginValues>({ email: '', password: '' });
    const { notice, setNotice, pending, send } = useAuthSubmission('signIn');
    const validation = validateLogin(values);
    const isValid = Object.keys(validation).length === 0;
    const errors = {
        email: values.email ? validation.email : undefined,
        password: values.password ? validation.password : undefined,
    };

    function setField(field: keyof LoginValues, value: string) {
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
