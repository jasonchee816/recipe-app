import { AuthError, generateAuthId, hashPassword, verifyPassword } from './authUtils';
import { getEmailError } from './validation';

function checkCancelled(signal: AbortSignal) {
    if (signal.aborted) {
        throw new AuthError('Sign-in was cancelled.');
    }
}

function normalize(credentials: auth.Credentials, signUp = false): auth.Credentials {
    const email = credentials.email.trim().toLowerCase();
    if (
        getEmailError(email) ||
        !credentials.password ||
        (signUp && credentials.password.length < 8)
    ) {
        throw new AuthError('Enter a valid email address and password.');
    }
    return { email, password: credentials.password };
}

export class LocalAuthService implements auth.AuthService {
    constructor(private readonly accounts: auth.AccountRepository) {}

    private session(account: auth.LocalAccount): auth.AuthSession {
        return {
            version: 1,
            sessionId: generateAuthId(),
            user: { id: account.id, email: account.email },
        };
    }

    async signUp(credentials: auth.Credentials, signal: AbortSignal): Promise<auth.AuthSession> {
        checkCancelled(signal);
        const { email, password } = normalize(credentials, true);
        if (await this.accounts.findByEmail(email)) {
            throw new AuthError('An account with this email already exists on this device.');
        }
        checkCancelled(signal);
        const record = await hashPassword(password);
        checkCancelled(signal);
        const account = { id: generateAuthId(), email, password: record };
        if (!(await this.accounts.insert(account))) {
            throw new AuthError('An account with this email already exists on this device.');
        }
        checkCancelled(signal);
        return this.session(account);
    }

    async signIn(credentials: auth.Credentials, signal: AbortSignal): Promise<auth.AuthSession> {
        checkCancelled(signal);
        const { email, password } = normalize(credentials);
        const account = await this.accounts.findByEmail(email);
        checkCancelled(signal);
        const valid = account && (await verifyPassword(password, account.password));
        checkCancelled(signal);
        if (!account || !valid) {
            throw new AuthError('The email or password is incorrect.');
        }
        return this.session(account);
    }

    async restore(session: auth.AuthSession, signal: AbortSignal): Promise<auth.AuthSession> {
        checkCancelled(signal);
        const account = await this.accounts.findById(session.user.id);
        checkCancelled(signal);
        if (!account) {
            throw new AuthError(
                'This local account is no longer available. Please sign in again.',
                true,
            );
        }
        return { ...session, user: { id: account.id, email: account.email } };
    }
}
