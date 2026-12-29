import { LocalAuthService } from '../src/LocalAuthService';
import { generateAuthId, hashPassword, verifyPassword } from '../src/authUtils';
import { session } from './fixtures';

jest.mock('../src/authUtils', () => ({
    ...jest.requireActual('../src/authUtils'),
    generateAuthId: jest.fn(),
    hashPassword: jest.fn(),
    verifyPassword: jest.fn(),
}));

const credentials = { email: ' Cook@Example.com ', password: '  recipe-password  ' };
const record = { salt: 'salt', hash: 'hash', iterations: 600000 };
const account: auth.LocalAccount = { id: 'test-user', email: 'cook@example.com', password: record };

function setup() {
    const accounts = {
        findByEmail: jest.fn().mockResolvedValue(null),
        findById: jest.fn().mockResolvedValue(account),
        insert: jest.fn().mockResolvedValue(true),
    };
    const hasher = {
        hash: jest.mocked(hashPassword).mockReset().mockResolvedValue(record),
        verify: jest.mocked(verifyPassword).mockReset().mockResolvedValue(true),
    };
    jest.mocked(generateAuthId).mockReset().mockReturnValue('a'.repeat(64));
    const service = new LocalAuthService(accounts);
    const signal = new AbortController().signal;
    return { accounts, hasher, service, signal };
}

test('sign-up normalizes email, hashes the exact password, and exposes metadata only', async () => {
    const { accounts, hasher, service, signal } = setup();
    const result = await service.signUp(credentials, signal);
    expect(hasher.hash).toHaveBeenCalledWith(credentials.password);
    expect(accounts.insert).toHaveBeenCalledWith({
        id: 'a'.repeat(64),
        email: 'cook@example.com',
        password: record,
    });
    expect(result.user).toEqual({ id: 'a'.repeat(64), email: 'cook@example.com' });
    expect(result).not.toHaveProperty('password');
    expect(JSON.stringify(result)).not.toContain('hash');
});

test.each(['existing', 'concurrent'] as const)('rejects %s duplicate emails', async kind => {
    const { accounts, hasher, service, signal } = setup();
    if (kind === 'existing') {
        accounts.findByEmail.mockResolvedValue(account);
    } else {
        accounts.insert.mockResolvedValue(false);
    }
    await expect(service.signUp(credentials, signal)).rejects.toThrow('already exists');
    if (kind === 'existing') {
        expect(hasher.hash).not.toHaveBeenCalled();
    }
});

test('sign-in verifies stored hash and never trims the password', async () => {
    const { accounts, hasher, service, signal } = setup();
    accounts.findByEmail.mockResolvedValue(account);
    expect(await service.signIn(credentials, signal)).toEqual(session());
    expect(accounts.findByEmail).toHaveBeenCalledWith('cook@example.com');
    expect(hasher.verify).toHaveBeenCalledWith(credentials.password, record);
});

test.each(['unknown', 'incorrect'] as const)(
    'uses a generic credential error for %s accounts/passwords',
    async kind => {
        const { accounts, hasher, service, signal } = setup();
        if (kind === 'incorrect') {
            accounts.findByEmail.mockResolvedValue(account);
            hasher.verify.mockResolvedValue(false);
        }
        await expect(service.signIn(credentials, signal)).rejects.toThrow(
            'email or password is incorrect',
        );
    },
);

test('restores canonical account metadata without a password or expiry', async () => {
    const { service, hasher, signal } = setup();
    const saved = session({ user: { id: 'test-user', email: 'stale@example.com' } });
    expect(await service.restore(saved, signal)).toEqual(session());
    expect(hasher.verify).not.toHaveBeenCalled();
});

test('missing account invalidates the session', async () => {
    const { service, accounts, signal } = setup();
    accounts.findById.mockResolvedValue(null);
    await expect(service.restore(session(), signal)).rejects.toMatchObject({
        invalidSession: true,
    });
});

test('cancelled hashing never creates an account', async () => {
    const { service, hasher, accounts } = setup();
    const request = new AbortController();
    hasher.hash.mockImplementation(async () => {
        request.abort();
        return record;
    });
    await expect(service.signUp(credentials, request.signal)).rejects.toThrow('cancelled');
    expect(accounts.insert).not.toHaveBeenCalled();
});

test('pre-aborted sign-in never accesses storage', async () => {
    const { service, accounts } = setup();
    const request = new AbortController();
    request.abort();
    await expect(service.signIn(credentials, request.signal)).rejects.toThrow('cancelled');
    expect(accounts.findByEmail).not.toHaveBeenCalled();
});

test.each([
    { email: 'bad', password: 'valid-password' },
    { email: 'cook@example.com', password: '' },
    { email: 'cook@example.com', password: 'short' },
])('rejects invalid sign-up input: %s', async input => {
    const { service, accounts, signal } = setup();
    await expect(service.signUp(input, signal)).rejects.toThrow('valid email address and password');
    expect(accounts.insert).not.toHaveBeenCalled();
});
