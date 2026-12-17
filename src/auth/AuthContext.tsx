import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from 'react';
import {
    ApiError,
    authApi,
    clearToken,
    getToken,
    setToken,
    type RegisterInput,
    type User,
} from '../api/client';
interface AuthContextValue {
    user: User | null;
    initializing: boolean;
    login: (username: string, password: string) => Promise<void>;
    register: (input: RegisterInput) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [initializing, setInitializing] = useState(true);

    useEffect(() => {
        const token = getToken();
        if (!token) {
            setInitializing(false);
            return;
        }

        let cancelled = false;

        authApi
            .me()
            .then((currentUser) => {
                if (!cancelled) setUser(currentUser);
            })
            .catch((error: unknown) => {
                if (cancelled) return;

                // token 过期或无效，清掉，显示登录页
                if (error instanceof ApiError && error.status === 401) {
                    clearToken();
                }

                setUser(null);
            })
            .finally(() => {
                if (!cancelled) setInitializing(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    async function login(username: string, password: string): Promise<void> {
        const data = await authApi.login(username, password);
        setToken(data.access_token);
        setUser(data.user);
    }

    async function register(input: RegisterInput): Promise<void> {
        await authApi.register(input);
        // 注册成功后自动登录，少一步操作
        await login(input.username, input.password);
    }

    function logout(): void {
        clearToken();
        setUser(null);
    }

    return (
        <AuthContext.Provider
            value={{ user, initializing, login, register, logout }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth 必须在 AuthProvider 内使用');
    }

    return context;
}
