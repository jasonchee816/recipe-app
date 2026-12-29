import QuickCrypto, { Buffer } from 'react-native-quick-crypto';

const iterations = 600000;

function derive(password: string, salt: string, count: number): Promise<string> {
    return new Promise((resolve, reject) => {
        QuickCrypto.pbkdf2(
            password,
            Buffer.from(salt, 'hex'),
            count,
            32,
            'sha256',
            (error, key) => {
                if (error || !key) {
                    reject(error ?? new Error('Password hashing failed.'));
                } else {
                    resolve(key.toString('hex'));
                }
            },
        );
    });
}

export function generateAuthId() {
    return QuickCrypto.randomBytes(32).toString('hex');
}

export async function hashPassword(password: string): Promise<auth.PasswordRecord> {
    const salt = QuickCrypto.randomBytes(16).toString('hex');
    return { salt, hash: await derive(password, salt, iterations), iterations };
}

export async function verifyPassword(
    password: string,
    record: auth.PasswordRecord,
): Promise<boolean> {
    if (
        !/^[a-f0-9]{32}$/.test(record.salt) ||
        !/^[a-f0-9]{64}$/.test(record.hash) ||
        record.iterations !== iterations
    ) {
        return false;
    }
    const candidate = await derive(password, record.salt, record.iterations);
    return QuickCrypto.timingSafeEqual(
        Buffer.from(candidate, 'hex'),
        Buffer.from(record.hash, 'hex'),
    );
}

export class AuthError extends Error {
    constructor(message: string, readonly invalidSession = false) {
        super(message);
        this.name = 'AuthError';
    }
}

export function authErrorMessage(error: unknown): string {
    return error instanceof AuthError ? error.message : 'Something went wrong. Please try again.';
}

export function isAuthSession(value: unknown): value is auth.AuthSession {
    if (!value || typeof value !== 'object') {
        return false;
    }
    const session = value as Partial<auth.AuthSession>;
    return (
        session.version === 1 &&
        typeof session.sessionId === 'string' &&
        /^[a-f0-9]{64}$/.test(session.sessionId) &&
        typeof session.user?.id === 'string' &&
        session.user.id.length > 0 &&
        (session.user.email === undefined || typeof session.user.email === 'string')
    );
}
