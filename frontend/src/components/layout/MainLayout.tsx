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
  ChevronRight,
} from 'lucide-react';

import {
  resolveTokenToRouteKey,
  ROUTE_KEY_LABELS,
} from '../../security/routeSecurity';
import { useSecurity } from '../../context/SecurityContext';
import { useServices } from '../../context/ServicesContext';

interface NavGroup {
  groupName: string;
  items: {
    name: string;
    to: string;
    icon: React.ElementType;
    badge?: string;
  }[];
}

export const MainLayout: React.FC = () => {
  const location = useLocation();
  const { tokens } = useSecurity();
  const { wsOnline, aiOnline } = useServices();

  const navGroups: NavGroup[] = [
    {
      groupName: 'OPERACIONES',
      items: [
        {
          name: 'Dashboard Central',
          to: `/v/${tokens?.DASHBOARD || ''}`,
          icon: LayoutDashboard,
        },
        {
          name: 'Simulador GPS',
          to: `/v/${tokens?.SIMULATOR || ''}`,
          icon: Radio,
          badge: 'Demo',
        },
      ],
    },
    {
      groupName: 'GESTIÓN DE FLOTA',
      items: [
        {
          name: 'Flota de Vehículos',
          to: `/v/${tokens?.VEHICLES || ''}`,
          icon: Car,
        },
        {
          name: 'Conductores',
          to: `/v/${tokens?.CLIENTS || ''}`,
          icon: Users,
        },
      ],
    },
    {
      groupName: 'INTELIGENCIA & AUDITORÍA',
      items: [
        {
          name: 'Auditoría & Reportes',
          to: `/v/${tokens?.REPORTS || ''}`,
          icon: BarChart3,
        },
      ],
    },
  ];

  const getBreadcrumbPageName = () => {
    // Extract token from /v/:token
    if (location.pathname.startsWith('/v/')) {
      const token = location.pathname.replace('/v/', '');
      const matchedKey = resolveTokenToRouteKey(token);
      if (matchedKey) {
        return ROUTE_KEY_LABELS[matchedKey];
      }
    }
    return 'Dashboard Central';
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-800 font-sans">
      {/* Light Clean Corporate Sidebar (w-72) */}
      <aside className="w-72 flex-shrink-0 bg-white border-r border-slate-200/90 flex flex-col justify-between shadow-xs z-30">
        <div className="flex flex-col h-full">
          {/* Brand Header */}
          <div className="h-20 flex items-center px-6 gap-3.5 border-b border-slate-100 bg-gradient-to-r from-blue-50/40 to-transparent">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-600 to-blue-700 flex items-center justify-center text-white shadow-md shadow-blue-600/20">
              <ShieldCheck className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-slate-900 text-[1.15rem] tracking-tight">FleetTrack</span>
                <span className="text-[0.7rem] font-extrabold px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/80 font-mono shadow-2xs">
                  PRO
                </span>
              </div>
              <p className="text-[0.8rem] font-medium text-slate-500 mt-0.5">Telemetría Satelital & IA</p>
            </div>
          </div>

          {/* Grouped Navigation */}
          <nav className="flex-1 overflow-y-auto p-4 space-y-6 custom-thin-scrollbar">
            {navGroups.map((group) => (
              <div key={group.groupName} className="space-y-1">
                <span className="text-[0.725rem] font-bold tracking-wider text-slate-400 px-3.5 uppercase block">
                  {group.groupName}
                </span>
                <div className="space-y-1 mt-1.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                          `group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[0.875rem] transition-all duration-150 ${
                            isActive
                              ? 'bg-blue-50/80 text-blue-700 shadow-2xs border border-blue-200/70 font-bold'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium border border-transparent'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <div className="flex items-center gap-3">
                              <Icon
                                className={`w-4.5 h-4.5 transition-colors ${
                                  isActive
                                    ? 'text-blue-600 stroke-[2.3]'
                                    : 'text-slate-400 group-hover:text-slate-600 stroke-[2]'
                                }`}
                              />
                              <span>{item.name}</span>
                            </div>
                            {item.badge && (
                              <span className="text-[0.7rem] font-bold font-mono uppercase px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/80 shadow-2xs">
                                {item.badge}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Sidebar System Status Footer */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/40">
            <div className="p-3.5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    {wsOnline && aiOnline ? (
                      <>
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </>
                    ) : (
                      <>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                      </>
                    )}
                  </span>
                  <span className="text-[0.8rem] font-bold text-slate-800">Servicios Conectados</span>
                </div>
                <Signal className={`w-4 h-4 ${wsOnline && aiOnline ? 'text-emerald-600' : 'text-slate-400'}`} />
              </div>

              <div className="flex justify-between items-center text-[0.775rem] text-slate-500 font-medium">
                <span className="font-mono">WebSocket :4000</span>
                <span
                  className={`px-2 py-0.5 rounded-md font-mono font-bold text-[0.725rem] border shadow-2xs transition-colors duration-300 ${
                    wsOnline
                      ? 'text-emerald-700 bg-emerald-50 border-emerald-200/80'
                      : 'text-rose-700 bg-rose-50 border-rose-200/80'
                  }`}
                >
                  {wsOnline ? 'Online' : 'Offline'}
                </span>
              </div>

              <div className="flex justify-between items-center text-[0.775rem] text-slate-500 font-medium">
                <span className="font-mono">K-Means AI :8000</span>
                <span
                  className={`px-2 py-0.5 rounded-md font-mono font-bold text-[0.725rem] border shadow-2xs transition-colors duration-300 ${
                    aiOnline
                      ? 'text-emerald-700 bg-emerald-50 border-emerald-200/80'
                      : 'text-rose-700 bg-rose-50 border-rose-200/80'
                  }`}
                >
                  {aiOnline ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Pane with Top Header */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-8 flex items-center justify-between flex-shrink-0 shadow-2xs z-20">
          {/* Dynamic Route Breadcrumb: FleetTrack > Section */}
          <nav aria-label="Ruta de navegación" className="flex items-center gap-2 text-[0.925rem]">
            <span className="font-semibold text-slate-500 hover:text-slate-800 transition-colors">
              FleetTrack
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 stroke-[2.2]" />
            <span className="font-bold text-slate-900 bg-slate-100/90 px-2.5 py-1 rounded-lg border border-slate-200/70 shadow-2xs">
              {getBreadcrumbPageName()}
            </span>
          </nav>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50/70 border border-blue-200/70 rounded-xl text-[0.8rem] font-bold text-blue-700 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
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
