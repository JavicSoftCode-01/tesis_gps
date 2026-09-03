/**
 * Security Context & Token Provider
 * 
 * @author Security Architecture Team
 * @description Provides dynamically negotiated 256-character cryptographic tokens across the React tree.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  RouteTokensMap,
  initializeRouteTokens,
  getActiveRouteTokens,
} from '../security/routeSecurity';

interface SecurityContextValue {
  tokens: RouteTokensMap | null;
  isLoading: boolean;
}

const SecurityContext = createContext<SecurityContextValue>({
  tokens: null,
  isLoading: true,
});

export const SecurityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tokens, setTokens] = useState<RouteTokensMap | null>(getActiveRouteTokens());
  const [isLoading, setIsLoading] = useState<boolean>(!tokens);

  useEffect(() => {
    let isMounted = true;

    initializeRouteTokens().then((resolvedTokens) => {
      if (isMounted) {
        setTokens(resolvedTokens);
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  if (isLoading || !tokens) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 space-y-4">
        <div className="w-10 h-10 border-3 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
        <p className="text-slate-600 font-bold text-sm font-mono tracking-tight">
          Negociando Protocolo de Seguridad Criptográfico (256-bit)...
        </p>
      </div>
    );
  }

  return (
    <SecurityContext.Provider value={{ tokens, isLoading }}>
      {children}
    </SecurityContext.Provider>
  );
};

export const useSecurity = (): SecurityContextValue => useContext(SecurityContext);
