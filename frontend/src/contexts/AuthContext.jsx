import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useAuthStore } from '../store/AuthStore';

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
    const user = useAuthStore((state) => state.user);
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
    const isLoading = useAuthStore((state) => state.isLoading);
    const checkAuth = useAuthStore((state) => state.checkAuth);
    const loggedOut = useAuthStore((state) => state.loggedOut);

    useEffect(() => {
        void checkAuth();
    }, [checkAuth]);

    const logout = useCallback(async () => {
        await loggedOut();
    }, [loggedOut]);

    const value = useMemo(() => ({ user, isLoggedIn, isLoading, logout }), [user, isLoggedIn, isLoading, logout]);
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx)
        throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
