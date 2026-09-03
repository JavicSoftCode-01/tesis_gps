import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import DashboardPage from './pages/DashboardPage';
import VehiclesPage from './pages/VehiclesPage';
import ClientsPage from './pages/ClientsPage';
import SimulatorPage from './pages/SimulatorPage';
import ReportsPage from './pages/ReportsPage';
import { ToastProvider } from './context/ToastContext';
import { SecurityProvider, useSecurity } from './context/SecurityContext';
import { ServicesProvider } from './context/ServicesContext';
import SecurityRouteGuard from './security/SecurityRouteGuard';

const AppRoutes: React.FC = () => {
  const { tokens } = useSecurity();

  if (!tokens) return null;

  return (
    <Routes>
      {/* Global Security & WAF URL Threat Guard */}
      <Route element={<SecurityRouteGuard />}>
        <Route path="/" element={<MainLayout />}>
          {/* Root redirect to dynamic 256-character secured dashboard */}
          <Route
            index
            element={<Navigate to={`/v/${tokens.DASHBOARD}`} replace />}
          />

          {/* Dynamic Cryptographic Routes (256 characters) */}
          <Route path={`v/${tokens.DASHBOARD}`} element={<DashboardPage />} />
          <Route path={`v/${tokens.SIMULATOR}`} element={<SimulatorPage />} />
          <Route path={`v/${tokens.VEHICLES}`} element={<VehiclesPage />} />
          <Route path={`v/${tokens.CLIENTS}`} element={<ClientsPage />} />
          <Route path={`v/${tokens.REPORTS}`} element={<ReportsPage />} />

          {/* Wildcard fallback */}
          <Route
            path="*"
            element={<Navigate to={`/v/${tokens.DASHBOARD}`} replace />}
          />
        </Route>
      </Route>
    </Routes>
  );
};

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <SecurityProvider>
        <ServicesProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </ServicesProvider>
      </SecurityProvider>
    </ToastProvider>
  );
};

export default App;
