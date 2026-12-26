import React, { createContext, useContext, useState, useEffect } from 'react';
import { Operator, fetchCurrentUserApi, loginApi, logoutApi } from '../services/api';

interface AuthContextType {
  operator: Operator | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [operator, setOperator] = useState<Operator | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    const checkSession = async () => {
      try {
        const data = await fetchCurrentUserApi();
        if (isMounted && data.operator) {
          setOperator(data.operator);
        }
      } catch {
        if (isMounted) {
          setOperator(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    checkSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (credentials: { email: string; password: string }) => {
    const data = await loginApi(credentials);
    setOperator(data.operator);
  };

  const logout = async () => {
    try {
      await logoutApi();
    } finally {
      setOperator(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        operator,
        isAuthenticated: !!operator,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  }
  return context;
};

