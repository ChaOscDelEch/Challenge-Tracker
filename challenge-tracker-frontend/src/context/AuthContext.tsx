import { useState, useEffect, ReactNode } from 'react';
import type { User, AuthResponse, LoginRequest, RegisterRequest } from '../types/index';
import { api, storage } from '../lib/api';
import { AuthContext, type AuthContextType } from './auth-context';

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth state from localStorage
  useEffect(() => {
    const initializeAuth = () => {
      const storedToken = storage.getToken();
      const storedUser = storage.getUser();

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(storedUser);
      }
      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (credentials: LoginRequest): Promise<void> => {
    setIsLoading(true);
    try {
      const response = await api.post<AuthResponse>('/auth/login', credentials);
      const { token: newToken, user: newUser } = response.data;

      // Update state
      setToken(newToken);
      setUser(newUser);

      // Persist to localStorage
      storage.setToken(newToken);
      storage.setUser(newUser);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: RegisterRequest): Promise<void> => {
    setIsLoading(true);
    try {
      const response = await api.post<AuthResponse>('/auth/register', userData);
      const { token: newToken, user: newUser } = response.data;

      // Update state
      setToken(newToken);
      setUser(newUser);

      // Persist to localStorage
      storage.setToken(newToken);
      storage.setUser(newUser);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = (): void => {
    // Clear state
    setToken(null);
    setUser(null);

    // Clear localStorage
    storage.clear();
  };

  const refreshUser = async (): Promise<void> => {
    try {
      if (!token) return;

      const response = await api.get<User>('/auth/me');
      const updatedUser = response.data;

      setUser(updatedUser);
      storage.setUser(updatedUser);
    } catch (error) {
      // If refresh fails, logout the user
      logout();
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: !!token && !!user,
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

