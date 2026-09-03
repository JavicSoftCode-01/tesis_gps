import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import DashboardPage from './pages/DashboardPage';
import VehiclesPage from './pages/VehiclesPage';
import ClientsPage from './pages/ClientsPage';
import SimulatorPage from './pages/SimulatorPage';
import ReportsPage from './pages/ReportsPage';
import { ToastProvider } from './context/ToastContext';
import SecurityRouteGuard from './security/SecurityRouteGuard';
import { SECURE_ROUTE_TOKENS } from './security/routeSecurity';

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          {/* Global Security & WAF URL Sanitizer Guard */}
          <Route element={<SecurityRouteGuard />}>
            <Route path="/" element={<MainLayout />}>
              {/* Root redirect to 256-character secured dashboard */}
              <Route
                index
                element={<Navigate to={`/v/${SECURE_ROUTE_TOKENS.DASHBOARD}`} replace />}
              />

              {/* Cryptographically Hashed Routes (256 characters) */}
              <Route path={`v/${SECURE_ROUTE_TOKENS.DASHBOARD}`} element={<DashboardPage />} />
              <Route path={`v/${SECURE_ROUTE_TOKENS.SIMULATOR}`} element={<SimulatorPage />} />
              <Route path={`v/${SECURE_ROUTE_TOKENS.VEHICLES}`} element={<VehiclesPage />} />
              <Route path={`v/${SECURE_ROUTE_TOKENS.CLIENTS}`} element={<ClientsPage />} />
              <Route path={`v/${SECURE_ROUTE_TOKENS.REPORTS}`} element={<ReportsPage />} />

              {/* Legacy fallback / threat interceptor */}
              <Route
                path="*"
                element={<Navigate to={`/v/${SECURE_ROUTE_TOKENS.DASHBOARD}`} replace />}
              />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
};

export default App;
