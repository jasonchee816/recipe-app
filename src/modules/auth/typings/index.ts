export {};

declare global {
    namespace auth {
        type AuthUser = { id: string; email?: string };

        /** Never dispatch sessions through Redux or persist them in AsyncStorage. */
        type AuthSession = {
            version: 1;
            sessionId: string;
            user: AuthUser;
        };

        type Credentials = { email: string; password: string };
        type PasswordRecord = { salt: string; hash: string; iterations: number };
        type LocalAccount = AuthUser & { email: string; password: PasswordRecord };

        type AuthState = {
            status: 'restoring' | 'signedOut' | 'signedIn' | 'unavailable';
            user: AuthUser | null;
            notice?: string;
        };

        interface AuthService {
            signIn(credentials: Credentials, signal: AbortSignal): Promise<AuthSession>;
            signUp(credentials: Credentials, signal: AbortSignal): Promise<AuthSession>;
            restore(session: AuthSession, signal: AbortSignal): Promise<AuthSession>;
        }

        interface SessionStorage {
            read(): Promise<AuthSession | null>;
            write(session: AuthSession): Promise<void>;
            clear(): Promise<void>;
        }

        interface AccountRepository {
            findByEmail(email: string): Promise<LocalAccount | null>;
            findById(id: string): Promise<LocalAccount | null>;
            /** Returns false when the unique email already exists. */
            insert(account: LocalAccount): Promise<boolean>;
        }

        interface AuthSessionActions {
            authenticate(
                kind: 'signIn' | 'signUp',
                credentials: Credentials,
                signal?: AbortSignal,
            ): Promise<void>;
            restore(): Promise<void>;
            signOut(): Promise<void>;
        }
    }
}
