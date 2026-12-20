import {z} from 'zod'
import { useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import {AuthContext,type User} from './AuthContextData'
// Simulated Google OAuth accounts
const googleAccounts = [
  { email: 'admin@luminar.ai', name: 'Admin User', role: 'admin' as const, avatar: 'https://ui-avatars.com/api/?name=Admin+User&background=4F46E5&color=fff' },
  { email: 'john.doe@gmail.com', name: 'John Doe', role: 'user' as const, avatar: 'https://ui-avatars.com/api/?name=John+Doe&background=10B981&color=fff' },
];

// Simulated GitHub OAuth accounts
const githubAccounts = [
  { email: 'dev@github.com', name: 'Dev User', role: 'admin' as const, avatar: 'https://ui-avatars.com/api/?name=Dev+User&background=1F2937&color=fff' },
  { email: 'coder@github.com', name: 'Code Master', role: 'user' as const, avatar: 'https://ui-avatars.com/api/?name=Code+Master&background=6366F1&color=fff' },
];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for existing session on mount
    const storedUser = localStorage.getItem('lumina_r_user');
    if (storedUser) {
      try {
        const parsed = z.object({email:z.string(),name:z.string(),role:z.enum(['admin','user','viewer']).default('user'),avatar:z.string().optional(),provider:z.enum(['email','google','github']).optional(),createdAt:z.string().optional(),lastLogin:z.string().optional()}).parse(JSON.parse(storedUser));
        setUser(parsed);
      } catch {
        localStorage.removeItem('lumina_r_user');
      }
    } else {
      // Auto-login default user for Lumina One (no auth gates)
      const defaultUser: User = {
        email: 'user@lumina.one',
        name: 'Risk Manager',
        role: 'admin',
        provider: 'email',
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
      };
      setUser(defaultUser);
      localStorage.setItem('lumina_r_user', JSON.stringify(defaultUser));
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((userData: User) => {
    const userWithDefaults = {
      ...userData,
      role: userData.role || 'user',
      provider: userData.provider || 'email',
      createdAt: userData.createdAt || new Date().toISOString(),
      lastLogin: new Date().toISOString(),
    };
    setUser(userWithDefaults);
    localStorage.setItem('lumina_r_user', JSON.stringify(userWithDefaults));
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setIsLoading(true);

    // Simulate OAuth popup delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Simulate Google OAuth - randomly select an account or show picker
    const selectedAccount = googleAccounts[Math.floor(Math.random() * googleAccounts.length)];

    const userData: User = {
      email: selectedAccount.email,
      name: selectedAccount.name,
      role: selectedAccount.role,
      avatar: selectedAccount.avatar,
      provider: 'google',
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
    };

    setUser(userData);
    localStorage.setItem('lumina_r_user', JSON.stringify(userData));
    setIsLoading(false);
  }, []);

  const loginWithGitHub = useCallback(async () => {
    setIsLoading(true);

    // Simulate OAuth popup delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Simulate GitHub OAuth
    const selectedAccount = githubAccounts[Math.floor(Math.random() * githubAccounts.length)];

    const userData: User = {
      email: selectedAccount.email,
      name: selectedAccount.name,
      role: selectedAccount.role,
      avatar: selectedAccount.avatar,
      provider: 'github',
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
    };

    setUser(userData);
    localStorage.setItem('lumina_r_user', JSON.stringify(userData));
    setIsLoading(false);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('lumina_r_user');
  }, []);

  const updateUser = useCallback((updates: Partial<User>) => {
    setUser(prev => {
      if (!prev) return null;
      const updated = { ...prev, ...updates };
      localStorage.setItem('lumina_r_user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        isAdmin: user?.role === 'admin',
        login,
        loginWithGoogle,
        loginWithGitHub,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

