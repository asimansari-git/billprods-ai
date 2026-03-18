import React, { createContext, useContext, useState, useEffect } from 'react';
import { getAuthToken, setAuthToken, removeAuthToken } from '../services/apiService';

interface User {
    id: number;
    email: string;
    tier: string;
    token_balance: number;
    subscription_end_date: string | null;
}

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (email: string, password: string) => Promise<void>;
    verify: (token: string) => Promise<void>;
    updateUser: () => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const initAuth = async () => {
            const token = getAuthToken();
            if (token) {
                try {
                    const res = await fetch('http://localhost:8000/api/auth/me', {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    if (res.ok) {
                        const userData = await res.json();
                        setUser(userData);
                    } else {
                        removeAuthToken();
                    }
                } catch (error) {
                    removeAuthToken();
                }
            }
            setIsLoading(false);
        };
        initAuth();
    }, []);

    const login = async (email: string, password: string) => {
        const formData = new URLSearchParams();
        formData.append('email', email); // OAuth2 expects username
        formData.append('password', password);

        const res = await fetch('http://localhost:8000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (!res.ok) throw new Error('Login failed');
        const data = await res.json();
        setAuthToken(data.access_token);

        // Fetch user info
        const userRes = await fetch('http://localhost:8000/api/auth/me', {
            headers: { Authorization: `Bearer ${data.access_token}` }
        });
        const userData = await userRes.json();
        setUser(userData);
    };

    const register = async (email: string, password: string) => {
        const res = await fetch('http://localhost:8000/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (!res.ok) {
            const errorData = await res.json();
            throw new Error(errorData.detail || 'Registration failed');
        }

        // We no longer auto-login because the account is unverified.
        // The user must click the link in their email.
    };

    const verify = async (token: string) => {
        const res = await fetch(`http://localhost:8000/api/auth/verify?token=${token}`, {
            method: 'POST'
        });

        if (!res.ok) {
            const errorData = await res.json();
            throw new Error(errorData.detail || 'Verification failed');
        }

        const data = await res.json();
        setAuthToken(data.access_token);

        // Fetch user info
        const userRes = await fetch('http://localhost:8000/api/auth/me', {
            headers: { Authorization: `Bearer ${data.access_token}` }
        });
        const userData = await userRes.json();
        setUser(userData);
    };

    const updateUser = async () => {
        const token = getAuthToken();
        if (!token) return;
        const res = await fetch('http://localhost:8000/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
            const userData = await res.json();
            setUser(userData);
        }
    };

    const logout = () => {
        removeAuthToken();
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, register, verify, updateUser, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
