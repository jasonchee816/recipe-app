import { createKeychainSessionStorage } from '../../persistence/src/KeychainSessionStorage';
import { SQLiteAccountRepository } from '../../persistence/src/SQLiteAccountRepository';
import { LocalAuthService } from './LocalAuthService';

// Construction does not open SQLite, read Keychain, or start authentication.
export const authService = new LocalAuthService(new SQLiteAccountRepository());
export const sessionStorage = createKeychainSessionStorage();
