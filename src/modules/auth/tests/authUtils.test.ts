import { generateAuthId, hashPassword, verifyPassword } from '../src/authUtils';

test('passwords use unique salts and verify through the established crypto API', async () => {
    const first = await hashPassword(' recipe-password ');
    const second = await hashPassword(' recipe-password ');
    expect(first.iterations).toBe(600000);
    expect(first.hash).toMatch(/^[a-f0-9]{64}$/);
    expect(first.salt).not.toBe(second.salt);
    expect(first.hash).not.toBe(second.hash);
    expect(await verifyPassword(' recipe-password ', first)).toBe(true);
    expect(await verifyPassword('recipe-password', first)).toBe(false);
    expect(await verifyPassword('wrong', first)).toBe(false);
});

test('malformed password records fail closed', async () => {
    expect(await verifyPassword('password', { salt: 'bad', hash: 'bad', iterations: 1 })).toBe(
        false,
    );
});

test('identifiers use native cryptographic randomness', () => {
    const first = generateAuthId();
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(generateAuthId()).not.toBe(first);
});
