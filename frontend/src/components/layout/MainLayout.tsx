import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  Car,
  Users,
  BarChart3,
  ShieldCheck,
  Signal,
  MapPin,
  ChevronRight,
  Menu,
  X,
  LogOut,
  UserCheck,
} from 'lucide-react';
import { useServices } from '../../context/ServicesContext';
import { useAuth } from '../../context/AuthContext';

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
  const navigate = useNavigate();
  const { wsOnline, aiOnline } = useServices();
  const { operator, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navGroups: NavGroup[] = [
    {
      groupName: 'OPERACIONES',
      items: [
        {
          name: 'Dashboard Central',
          to: '/dashboard',
          icon: LayoutDashboard,
        },
        {
          name: 'Simulador GPS',
          to: '/simulator',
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
          to: '/vehicles',
          icon: Car,
        },
        {
          name: 'Conductores',
          to: '/clients',
          icon: Users,
        },
      ],
    },
    {
      groupName: 'INTELIGENCIA & AUDITORÍA',
      items: [
        {
          name: 'Auditoría & Reportes',
          to: '/reports',
          icon: BarChart3,
        },
      ],
    },
  ];

  const getBreadcrumbPageName = () => {
    const path = location.pathname;
    if (path.includes('dashboard')) return 'Dashboard Central';
    if (path.includes('simulator')) return 'Simulador GPS';
    if (path.includes('vehicles')) return 'Flota de Vehículos';
    if (path.includes('clients')) return 'Directorio de Conductores';
    if (path.includes('reports')) return 'Auditoría Forense & IA';
    return 'Panel Operativo';
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between">
      <div>
        {/* Brand Header */}
        <div className="h-16 md:h-20 flex items-center px-6 gap-3.5 border-b border-slate-100 bg-gradient-to-r from-blue-50/40 to-transparent">
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/20">
            <ShieldCheck className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-slate-900 text-base md:text-[1.15rem] tracking-tight">FleetTrack</span>
              <span className="text-[0.65rem] md:text-[0.7rem] font-extrabold px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/80 font-mono">
                PRO
              </span>
            </div>
            <p className="text-[0.75rem] md:text-[0.8rem] font-medium text-slate-500">Telemetría Satelital & IA</p>
          </div>
        </div>

        {/* Grouped Navigation */}
        <nav className="p-4 space-y-5">
          {navGroups.map((group) => (
            <div key={group.groupName} className="space-y-1">
              <span className="text-[0.7rem] font-bold tracking-wider text-slate-400 px-3 uppercase block">
                {group.groupName}
              </span>
              <div className="space-y-1 mt-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `group flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-all duration-150 ${
                          isActive
                            ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200/80'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 font-medium border border-transparent'
                        }`
                      }
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="w-4.5 h-4.5 text-slate-400 group-hover:text-slate-700" />
                        <span>{item.name}</span>
                      </div>
                      {item.badge && (
                        <span className="text-[0.65rem] font-bold font-mono uppercase px-2 py-0.5 rounded-md bg-blue-100/70 text-blue-700">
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
      </div>

      {/* Footer Operator & Status */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/40 space-y-3">
        {/* Operator Profile */}
        <div className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200/80 text-xs">
          <div className="flex items-center gap-2 truncate">
            <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold flex-shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="truncate">
              <p className="font-bold text-slate-800 truncate">{operator?.full_name || 'Operador'}</p>
              <p className="text-[0.65rem] text-slate-500 font-mono">{operator?.role || 'OPERATOR'}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Cerrar Sesión"
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* Live System Status Badges */}
        <div className="p-3 bg-white rounded-xl border border-slate-200/80 space-y-2 text-xs">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
            <span className="font-bold text-slate-700">Servicios Activos</span>
            <Signal className={`w-3.5 h-3.5 ${wsOnline && aiOnline ? 'text-emerald-600' : 'text-slate-400'}`} />
          </div>
          <div className="flex justify-between items-center text-[0.725rem]">
            <span className="text-slate-500 font-mono">WebSocket</span>
            <span className={`px-1.5 py-0.5 rounded font-mono font-bold ${wsOnline ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'}`}>
              {wsOnline ? 'Online' : 'Offline'}
            </span>
          </div>
          <div className="flex justify-between items-center text-[0.725rem]">
            <span className="text-slate-500 font-mono">K-Means AI</span>
            <span className={`px-1.5 py-0.5 rounded font-mono font-bold ${aiOnline ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'}`}>
              {aiOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-800 font-sans">
      {/* Desktop Sidebar (w-72, hidden on mobile) */}
      <aside className="hidden md:flex md:w-72 flex-shrink-0 bg-white border-r border-slate-200 flex-col justify-between shadow-xs z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer (Overlay when menu opened on <768px viewports) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] bg-white h-full shadow-2xl z-10">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Pane */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-8 flex items-center justify-between flex-shrink-0 shadow-2xs z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 md:hidden text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
              aria-label="Abrir menú"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <nav aria-label="Ruta de navegación" className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-slate-500 hidden sm:inline">FleetTrack</span>
              <ChevronRight className="w-4 h-4 text-slate-400 stroke-[2] hidden sm:inline" />
              <span className="font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg text-xs md:text-sm">
                {getBreadcrumbPageName()}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 border border-blue-200/80 rounded-xl text-xs font-bold text-blue-700">
              <MapPin className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
              <span className="truncate max-w-[140px] sm:max-w-none">UNEMI • Milagro, Ecuador</span>
            </div>
          </div>
        </header>

        {/* Main View Area (Responsive padding) */}
        <main className="flex-1 overflow-y-auto bg-slate-50 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
