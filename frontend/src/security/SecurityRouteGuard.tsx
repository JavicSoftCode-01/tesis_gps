import React, { useEffect } from 'react';
import { useLocation, useNavigate, Outlet } from 'react-router-dom';
import {
  inspectUrlForThreats,
  resolveTokenToRouteKey,
} from './routeSecurity';
import { useSecurity } from '../context/SecurityContext';
import { useToast } from '../context/ToastContext';

export const SecurityRouteGuard: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { tokens } = useSecurity();
  const { showToast } = useToast();

  useEffect(() => {
    if (!tokens) return;

    const fullUrlTarget = `${location.pathname}${location.search}`;

    // 1. Inspect for SQL Injection, Command Injection, XSS, and Path Traversal
    const inspection = inspectUrlForThreats(fullUrlTarget);
    if (!inspection.isSafe) {
      console.warn(`[Security Alert] Malicious vector detected in URL: ${inspection.threatType}`);
      showToast(
        `Acceso bloqueado: Detección de amenaza (${inspection.threatType}) en la URL.`,
        'error',
        5000
      );
      navigate(`/v/${tokens.DASHBOARD}`, { replace: true });
      return;
    }

    // 2. Legacy Plain-Text Route Interceptor & Forwarder
    const normalizedPath = location.pathname.replace(/\/+$/, '');
    if (normalizedPath === '/simulator') {
      navigate(`/v/${tokens.SIMULATOR}`, { replace: true });
      return;
    }
    if (normalizedPath === '/vehicles') {
      navigate(`/v/${tokens.VEHICLES}`, { replace: true });
      return;
    }
    if (normalizedPath === '/clients') {
      navigate(`/v/${tokens.CLIENTS}`, { replace: true });
      return;
    }
    if (normalizedPath === '/reports') {
      navigate(`/v/${tokens.REPORTS}`, { replace: true });
      return;
    }
    if (normalizedPath === '' || normalizedPath === '/') {
      navigate(`/v/${tokens.DASHBOARD}`, { replace: true });
      return;
    }

    // 3. Verify token integrity if within /v/:token
    if (normalizedPath.startsWith('/v/')) {
      const token = normalizedPath.replace('/v/', '');
      const matchedKey = resolveTokenToRouteKey(token);
      if (!matchedKey) {
        showToast('Ruta criptográfica inválida o alterada. Redirigiendo...', 'warning', 3500);
        navigate(`/v/${tokens.DASHBOARD}`, { replace: true });
      }
    }
  }, [location.pathname, location.search, navigate, showToast, tokens]);

  return <Outlet />;
};

export default SecurityRouteGuard;
