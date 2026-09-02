import React from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  Car,
  Users,
  BarChart3,
  ShieldCheck,
  Signal,
  Sparkles,
} from 'lucide-react';

interface NavGroup {
  groupName: string;
  items: {
    name: string;
    to: string;
    icon: React.ElementType;
    badge?: string;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    groupName: 'OPERACIONES',
    items: [
      { name: 'Dashboard Central', to: '/', icon: LayoutDashboard },
      { name: 'Simulador GPS', to: '/simulator', icon: Radio, badge: 'Demo' },
    ],
  },
  {
    groupName: 'GESTIÓN DE FLOTA',
    items: [
      { name: 'Flota de Vehículos', to: '/vehicles', icon: Car },
      { name: 'Clientes & Conductores', to: '/clients', icon: Users },
    ],
  },
  {
    groupName: 'INTELIGENCIA & AUDITORÍA',
    items: [
      { name: 'Auditoría & Reportes', to: '/reports', icon: BarChart3 },
    ],
  },
];

export const MainLayout: React.FC = () => {
  const location = useLocation();

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
        return 'Monitor de Operaciones en Tiempo Real';
      case '/simulator':
        return 'Simulador de Telemetría GPS & Protocolo IoT';
      case '/vehicles':
        return 'Inventario y Control de Flota';
      case '/clients':
        return 'Directorio de Clientes & Calificación';
      case '/reports':
        return 'Auditoría de Conductores & Análisis K-Means';
      default:
        return 'Sistema de Rastreo GPS';
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-800 font-sans">
      {/* Light Clean Corporate Sidebar (w-72) */}
      <aside className="w-72 flex-shrink-0 bg-white border-r border-slate-200/90 flex flex-col justify-between shadow-xs z-30">
        <div className="flex flex-col h-full">
          {/* Brand Header */}
          <div className="h-20 flex items-center px-6 gap-3.5 border-b border-slate-100 bg-gradient-to-r from-blue-600/5 to-transparent">
            <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/20">
              <ShieldCheck className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-slate-900 text-[1.2rem] tracking-tight">FleetTrack</span>
                <span className="text-[0.85rem] font-extrabold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 font-mono">
                  PRO
                </span>
              </div>
              <p className="text-[0.85rem] font-medium text-slate-500">Telemetría Satelital & IA</p>
            </div>
          </div>

          {/* Grouped Navigation */}
          <nav className="flex-1 overflow-y-auto p-4 space-y-6">
            {NAV_GROUPS.map((group) => (
              <div key={group.groupName} className="space-y-1.5">
                <span className="text-[0.85rem] font-extrabold tracking-wider text-slate-400 px-3 uppercase">
                  {group.groupName}
                </span>
                <div className="space-y-1 mt-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                          `flex items-center justify-between px-3.5 py-3 rounded-xl text-[0.9rem] font-semibold transition-all duration-150 ${
                            isActive
                              ? 'bg-blue-50 text-blue-600 shadow-xs border border-blue-100 font-bold'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                          }`
                        }
                      >
                        <div className="flex items-center gap-3.5">
                          <Icon className="w-5 h-5 stroke-[2.2]" />
                          <span>{item.name}</span>
                        </div>
                        {item.badge && (
                          <span className="text-[0.85rem] font-extrabold uppercase px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                            {item.badge}
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Sidebar System Status Footer */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/60">
            <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                  </span>
                  <span className="text-[0.85rem] font-bold text-slate-800">Servicios Conectados</span>
                </div>
                <Signal className="w-4.5 h-4.5 text-emerald-600" />
              </div>
              <div className="flex justify-between text-[0.85rem] text-slate-500 font-medium">
                <span>WebSocket :4000</span>
                <span className="text-emerald-600 font-bold">Online</span>
              </div>
              <div className="flex justify-between text-[0.85rem] text-slate-500 font-medium">
                <span>K-Means AI :8000</span>
                <span className="text-emerald-600 font-bold">Online</span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Pane with Top Header */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-8 flex items-center justify-between flex-shrink-0 shadow-2xs z-20">
          <div>
            <h2 className="text-[1.1rem] font-bold text-slate-900">{getPageTitle()}</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3.5 py-1.5 bg-slate-100 rounded-lg text-[0.85rem] font-semibold text-slate-700">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Base: Milagro, Ecuador</span>
            </div>
          </div>
        </header>

        {/* Main View Area */}
        <main className="flex-1 overflow-y-auto bg-slate-50 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
