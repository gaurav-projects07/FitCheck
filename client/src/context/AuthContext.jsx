
import {
    createContext,
    useCallback,
    useEffect,
    useState,
} from "react";

import { authApi } from "../services/api";

// Shared authentication context.
const AuthContext = createContext(null);

const TOKEN_STORAGE_KEY = "fitcheck_token";

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(
        () => localStorage.getItem(TOKEN_STORAGE_KEY)
    );
    const [loading, setLoading] = useState(true);

    // Restore the authenticated user when the application starts.
    useEffect(() => {
        let isMounted = true;

        const restoreSession = async () => {
            if (!token) {
                if (isMounted) {
                    setLoading(false);
                }
                return;
            }

            try {
                const data = await authApi.getCurrentUser(token);

                if (isMounted) {
                    setUser(data.user);
                }
            } catch {
                localStorage.removeItem(TOKEN_STORAGE_KEY);

                if (isMounted) {
                    setToken(null);
                    setUser(null);
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        restoreSession();

        return () => {
            isMounted = false;
        };
    }, [token]);

    // Store the authenticated session.
    const saveSession = useCallback((data) => {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        setToken(data.token);
        setUser(data.user);
    }, []);

    // Register a new account.
    const register = useCallback(async (userData) => {
        const data = await authApi.register(userData);
        saveSession(data);
        return data.user;
    }, [saveSession]);

    // Authenticate an existing account.
    const login = useCallback(async (credentials) => {
        const data = await authApi.login(credentials);
        saveSession(data);
        return data.user;
    }, [saveSession]);

    // Clear the current session.
    const logout = useCallback(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
    }, []);

    const value = {
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        register,
        login,
        logout,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export default AuthContext;
