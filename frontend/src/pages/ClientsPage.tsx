import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  Search,
  Phone,
  CreditCard,
  Pencil,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Users,
} from 'lucide-react';
import EditClientModal, { ExtendedClient } from '../components/modals/EditClientModal';
import ConfirmDeleteModal from '../components/modals/ConfirmDeleteModal';
import BaseModal from '../components/common/BaseModal';
import Pagination from '../components/common/Pagination';
import { useToast } from '../context/ToastContext';
import { createClientApi } from '../services/api';
import {
  validateEcuadorianCedula,
  validatePersonName,
  validatePhoneNumber,
  formatEcuadorianPhone,
} from '../utils/validators';
import {
  sanitizeNumericInput,
  sanitizeTextInput,
  containsThreatVector,
} from '../security/inputSanitizer';

export interface ExtendedClientRecord extends ExtendedClient {
  high_risk_count?: number;
  medium_risk_count?: number;
}

type FilterTabType = 'ALL' | 'RELIABLE' | 'MEDIUM' | 'HIGH';

const PAGE_SIZE = 6;

const INITIAL_CLIENTS: ExtendedClientRecord[] = [
  {
    id: 'c-001',
    national_id: '0928374610',
    first_name: 'Carlos',
    last_name: 'Mendoza Ramos',
    phone: '+593 98 472 8192',
    is_active: true,
    risk_level: 'Alto',
    is_sanctioned: true,
    high_risk_count: 1,
    medium_risk_count: 0,
  },
  {
    id: 'c-002',
    national_id: '0912837465',
    first_name: 'Andrea',
    last_name: 'Vallejo Castro',
    phone: '+593 99 123 4567',
    is_active: true,
    risk_level: 'Bajo',
    is_sanctioned: false,
    high_risk_count: 0,
    medium_risk_count: 0,
  },
  {
    id: 'c-003',
    national_id: '1728394014',
    first_name: 'Jorge',
    last_name: 'Salazar Peña',
    phone: '+593 97 888 1290',
    is_active: true,
    risk_level: 'Medio',
    is_sanctioned: true,
    high_risk_count: 0,
    medium_risk_count: 2,
  },
  {
    id: 'c-004',
    national_id: '0956712343',
    first_name: 'Paola',
    last_name: 'Zambrano Mora',
    phone: '+593 96 345 6789',
    is_active: true,
    risk_level: 'Medio',
    is_sanctioned: false,
    high_risk_count: 0,
    medium_risk_count: 1,
  },
];

export const ClientsPage: React.FC = () => {
  const { showToast } = useToast();
  const [clients, setClients] = useState<ExtendedClientRecord[]>(INITIAL_CLIENTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTabType>('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ExtendedClientRecord | null>(null);
  const [deletingClient, setDeletingClient] = useState<ExtendedClientRecord | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    national_id: '',
    first_name: '',
    last_name: '',
    phone: '+593',
  });

  // Touched state for onBlur validation
  const [touched, setTouched] = useState({
    national_id: false,
    first_name: false,
    last_name: false,
    phone: false,
  });

  const [hasSubmitted, setHasSubmitted] = useState(false);

  // Reset pagination to page 1 upon search or filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterTab]);

  // Filter active clients
  const activeClients = clients.filter((c) => c.is_active !== false);

  const getClientCategory = (client: ExtendedClientRecord): 'HIGH' | 'MEDIUM' | 'RELIABLE' => {
    const highCount = client.high_risk_count ?? (client.risk_level === 'Alto' ? 1 : 0);
    const medCount = client.medium_risk_count ?? (client.risk_level === 'Medio' ? 2 : 0);

    if (client.is_sanctioned || highCount >= 1 || medCount >= 2) {
      return 'HIGH';
    }
    if (medCount === 1 || client.risk_level === 'Medio') {
      return 'MEDIUM';
    }
    return 'RELIABLE';
  };

  // Counts for tabs
  const countAll = activeClients.length;
  const countReliable = activeClients.filter((c) => getClientCategory(c) === 'RELIABLE').length;
  const countMedium = activeClients.filter((c) => getClientCategory(c) === 'MEDIUM').length;
  const countHigh = activeClients.filter((c) => getClientCategory(c) === 'HIGH').length;

  // Prioritization Sorting:
  // 1. Fiable (Rank 1 - First)
  // 2. Riesgo Medio (Rank 2 - Middle)
  // 3. Dado de Baja / Riesgo Alto (Rank 3 - Last)
  // Inside the same rank, the newest items (earlier in activeClients) stay on top.
  const sortedClients = [...activeClients].sort((a, b) => {
    const rankMap = { RELIABLE: 1, MEDIUM: 2, HIGH: 3 };
    const rankA = rankMap[getClientCategory(a)];
    const rankB = rankMap[getClientCategory(b)];
    return rankA - rankB;
  });

  const filtered = sortedClients.filter((c) => {
    const matchesSearch = c.national_id.includes(searchTerm);

    if (!matchesSearch) return false;

    if (filterTab === 'ALL') return true;
    return getClientCategory(c) === filterTab;
  });

  // Pagination calculation
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE) || 1;
  const paginatedClients = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // Real-time Validation States
  const cedulaValidation = validateEcuadorianCedula(formData.national_id);
  const firstNameValidation = validatePersonName(formData.first_name, 'El nombre');
  const lastNameValidation = validatePersonName(formData.last_name, 'El apellido');
  const phoneValidation = validatePhoneNumber(formData.phone);

  // Field Data Presence Checks (only validate when user has entered characters)
  const hasCedulaData = formData.national_id.trim().length > 0;
  const hasFirstNameData = formData.first_name.trim().length > 0;
  const hasLastNameData = formData.last_name.trim().length > 0;
  const rawPhoneDigits = formData.phone.replace(/\D/g, '').replace(/^593/, '');
  const hasPhoneData = rawPhoneDigits.length > 0;

  // Validation Display Flags
  const showCedulaError = !cedulaValidation.isValid && ((touched.national_id && hasCedulaData) || hasSubmitted);
  const showCedulaSuccess = cedulaValidation.isValid && hasCedulaData;

  const showFirstNameError = !firstNameValidation.isValid && ((touched.first_name && hasFirstNameData) || hasSubmitted);
  const showFirstNameSuccess = firstNameValidation.isValid && hasFirstNameData;

  const showLastNameError = !lastNameValidation.isValid && ((touched.last_name && hasLastNameData) || hasSubmitted);
  const showLastNameSuccess = lastNameValidation.isValid && hasLastNameData;

  const showPhoneError = !phoneValidation.isValid && ((touched.phone && hasPhoneData) || hasSubmitted);
  const showPhoneSuccess = phoneValidation.isValid && hasPhoneData;

  const isFormValid =
    cedulaValidation.isValid &&
    firstNameValidation.isValid &&
    lastNameValidation.isValid &&
    phoneValidation.isValid;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);

    if (!isFormValid) {
      return;
    }

    // Check duplicate Cedula locally
    const duplicateCedula = clients.some(
      (c) => c.national_id.trim() === formData.national_id.trim() && c.is_active !== false
    );
    if (duplicateCedula) {
      showToast(`Esta cédula ya existe en el registro (${formData.national_id}).`, 'error', 5000);
      return;
    }

    // Check duplicate Phone locally
    const duplicatePhone = clients.some(
      (c) => c.phone.trim() === formData.phone.trim() && c.is_active !== false
    );
    if (duplicatePhone) {
      showToast(`Este número de teléfono ya existe en el registro (${formData.phone}).`, 'error', 5000);
      return;
    }

    const newClient: ExtendedClientRecord = {
      id: `c-${Date.now().toString().slice(-4)}`,
      national_id: formData.national_id.trim(),
      first_name: formData.first_name.trim(),
      last_name: formData.last_name.trim(),
      phone: formData.phone.trim(),
      is_active: true,
      risk_level: 'Bajo',
      is_sanctioned: false,
      high_risk_count: 0,
      medium_risk_count: 0,
    };

    // Attempt to persist on backend
    createClientApi({
      national_id: newClient.national_id,
      first_name: newClient.first_name,
      last_name: newClient.last_name,
      phone: newClient.phone,
    }).catch((err: unknown) => {
      console.warn('[ClientsPage] Backend offline or conflict:', err);
    });

    setClients([newClient, ...clients]);
    setFormData({ national_id: '', first_name: '', last_name: '', phone: '+593' });
    setTouched({ national_id: false, first_name: false, last_name: false, phone: false });
    setHasSubmitted(false);
    setIsRegisterOpen(false);
    setCurrentPage(1);
    showToast(`Conductor ${newClient.first_name} ${newClient.last_name} registrado exitosamente.`, 'success', 5000);
  };

  const handleSaveEdit = (updated: ExtendedClient) => {
    // Check duplicate Cedula in others
    const duplicateCedula = clients.some(
      (c) => c.id !== updated.id && c.national_id.trim() === updated.national_id.trim() && c.is_active !== false
    );
    if (duplicateCedula) {
      showToast(`Ya existe otro conductor con la cédula ${updated.national_id}.`, 'error', 5000);
      return;
    }

    // Check duplicate Phone in others
    const duplicatePhone = clients.some(
      (c) => c.id !== updated.id && c.phone.trim() === updated.phone.trim() && c.is_active !== false
    );
    if (duplicatePhone) {
      showToast(`Ya existe otro conductor con el teléfono ${updated.phone}.`, 'error', 5000);
      return;
    }

    setClients((prev) =>
      prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c))
    );
    showToast('Datos del conductor actualizados correctamente.', 'success', 4000);
  };

  const handleConfirmDelete = () => {
    if (deletingClient) {
      setClients((prev) =>
        prev.map((c) => (c.id === deletingClient.id ? { ...c, is_active: false } : c))
      );
      showToast(`Conductor ${deletingClient.first_name} ${deletingClient.last_name} eliminado.`, 'info', 4000);
      setDeletingClient(null);
    }
  };

  const renderRiskBadge = (client: ExtendedClientRecord) => {
    const highCount = client.high_risk_count ?? (client.risk_level === 'Alto' ? 1 : 0);
    const medCount = client.medium_risk_count ?? (client.risk_level === 'Medio' ? 2 : 0);

    if (client.is_sanctioned || highCount >= 1) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[0.85rem] font-bold bg-red-50 text-red-700 border border-red-200 whitespace-nowrap">
          <ShieldAlert className="w-4 h-4 stroke-[2.2]" /> DADO DE BAJA (1x Riesgo Alto)
        </span>
      );
    }
    if (medCount >= 2) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[0.85rem] font-bold bg-red-50 text-red-700 border border-red-200 whitespace-nowrap">
          <ShieldAlert className="w-4 h-4 stroke-[2.2]" /> DADO DE BAJA (2x Riesgo Medio)
        </span>
      );
    }
    if (medCount === 1 || client.risk_level === 'Medio') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[0.85rem] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
          <AlertTriangle className="w-4 h-4 stroke-[2.2]" /> Advertencia (1/2 Riesgo Medio)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[0.85rem] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
        <ShieldCheck className="w-4 h-4 stroke-[2.2]" /> Conductor Fiable
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Enterprise Header Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200/80 flex items-center justify-center shadow-2xs flex-shrink-0">
            <Users className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[0.725rem] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200/80 font-mono shadow-2xs">
                Gestión de Clientes • Conductores
              </span>
            </div>
            <h1 className="text-[1.25rem] font-extrabold text-slate-900 tracking-tight">
              Directorio de Conductores
            </h1>
            <p className="text-[0.875rem] text-slate-500 font-medium">
              Administración de clientes, verificación de cédula y categorización de riesgo por IA
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-center flex-shrink-0">
          <button
            type="button"
            onClick={() => {
              setFormData({ national_id: '', first_name: '', last_name: '', phone: '+593' });
              setTouched({ national_id: false, first_name: false, last_name: false, phone: false });
              setHasSubmitted(false);
              setIsRegisterOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-[0.875rem] font-bold rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <UserPlus className="w-4.5 h-4.5 stroke-[2.5]" />
            Registrar Conductor
          </button>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
        {/* Search & Tabs Filter Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50/40">
          {/* Search Box (Numeric Only, Max 10 Digits) */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              placeholder="Buscar por cédula..."
              value={searchTerm}
              onChange={(e) => {
                const threat = containsThreatVector(e.target.value);
                if (threat.isMalicious) {
                  showToast('Caracteres no permitidos neutralizados por seguridad.', 'warning', 3000);
                }
                const numeric = sanitizeNumericInput(e.target.value, 10);
                setSearchTerm(numeric);
              }}
              className="w-full pl-11 pr-4 py-2.5 text-[0.9rem] font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 placeholder:text-slate-400 font-medium shadow-2xs"
            />
          </div>

          {/* Interactive Tabs Filter (Horizontally Aligned with Soft Translucent Corporate Palette) */}
          <div className="flex flex-wrap items-center gap-2">
            {/* 1. Tab: Fiable */}
            <button
              type="button"
              onClick={() => setFilterTab('RELIABLE')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[0.85rem] font-bold transition-all cursor-pointer shadow-2xs ${
                filterTab === 'RELIABLE'
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 ring-2 ring-emerald-500/20'
                  : 'bg-emerald-50/70 text-emerald-700/80 border border-emerald-200/60 hover:bg-emerald-100/70 hover:text-emerald-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4 stroke-[2.2]" />
              <span>Fiable</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-xs font-mono font-extrabold ${
                  filterTab === 'RELIABLE'
                    ? 'bg-emerald-200 text-emerald-950'
                    : 'bg-emerald-100/80 text-emerald-800'
                }`}
              >
                {countReliable}
              </span>
            </button>

            {/* 2. Tab: Riesgo Medio */}
            <button
              type="button"
              onClick={() => setFilterTab('MEDIUM')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[0.85rem] font-bold transition-all cursor-pointer shadow-2xs ${
                filterTab === 'MEDIUM'
                  ? 'bg-amber-100 text-amber-900 border border-amber-300 ring-2 ring-amber-500/20'
                  : 'bg-amber-50/70 text-amber-700/80 border border-amber-200/60 hover:bg-amber-100/70 hover:text-amber-900'
              }`}
            >
              <AlertTriangle className="w-4 h-4 stroke-[2.2]" />
              <span>Riesgo Medio</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-xs font-mono font-extrabold ${
                  filterTab === 'MEDIUM'
                    ? 'bg-amber-200 text-amber-950'
                    : 'bg-amber-100/80 text-amber-800'
                }`}
              >
                {countMedium}
              </span>
            </button>

            {/* 3. Tab: Riesgo Alto */}
            <button
              type="button"
              onClick={() => setFilterTab('HIGH')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[0.85rem] font-bold transition-all cursor-pointer shadow-2xs ${
                filterTab === 'HIGH'
                  ? 'bg-red-100 text-red-900 border border-red-300 ring-2 ring-red-500/20'
                  : 'bg-red-50/70 text-red-700/80 border border-red-200/60 hover:bg-red-100/70 hover:text-red-900'
              }`}
            >
              <ShieldAlert className="w-4 h-4 stroke-[2.2]" />
              <span>Riesgo Alto</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-xs font-mono font-extrabold ${
                  filterTab === 'HIGH'
                    ? 'bg-red-200 text-red-950'
                    : 'bg-red-100/80 text-red-800'
                }`}
              >
                {countHigh}
              </span>
            </button>

            {/* 4. Tab: Todos (At the right end) */}
            <button
              type="button"
              onClick={() => setFilterTab('ALL')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[0.85rem] font-bold transition-all cursor-pointer shadow-2xs ${
                filterTab === 'ALL'
                  ? 'bg-blue-100 text-blue-900 border border-blue-300 ring-2 ring-blue-500/20'
                  : 'bg-blue-50/70 text-blue-700/80 border border-blue-200/60 hover:bg-blue-100/70 hover:text-blue-900'
              }`}
            >
              <Users className="w-4 h-4 stroke-[2]" />
              <span>Todos</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-xs font-mono font-extrabold ${
                  filterTab === 'ALL'
                    ? 'bg-blue-200 text-blue-950'
                    : 'bg-blue-100/80 text-blue-800'
                }`}
              >
                {countAll}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Table Area (Max 6 rows visible per page with styled scrollbar) */}
        <div className="overflow-x-auto overflow-y-auto max-h-[500px] custom-thin-scrollbar">
          <table className="w-full text-left text-[0.9rem] text-slate-600">
            <thead className="bg-slate-50 text-[0.85rem] uppercase font-bold text-slate-500 border-b border-slate-100 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-4">Conductor</th>
                <th className="px-6 py-4">Cédula</th>
                <th className="px-6 py-4">Teléfono</th>
                <th className="px-6 py-4">Calificación de Riesgo IA</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedClients.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-[0.9rem]">
                    No se encontraron conductores en este filtro.
                  </td>
                </tr>
              ) : (
                paginatedClients.map((client) => {
                  const category = getClientCategory(client);
                  const avatarStyles =
                    category === 'RELIABLE'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80'
                      : category === 'MEDIUM'
                      ? 'bg-amber-50 text-amber-800 border-amber-200/80'
                      : 'bg-red-50 text-red-800 border-red-200/80';

                  return (
                    <tr key={client.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Driver Name & Semantic Avatar */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`w-10 h-10 rounded-xl font-extrabold text-[0.925rem] flex items-center justify-center border shadow-2xs transition-transform ${avatarStyles}`}
                          >
                            {client.first_name[0]}{client.last_name[0]}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-[0.955rem]">
                              {client.first_name} {client.last_name}
                            </div>
                            <div className="text-[0.8rem] text-slate-400 font-medium mt-0.5">
                              Conductor Evaluado por IA
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Monospace Cédula Chip (Matches Vehicles plate styling) */}
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-2 font-mono font-bold text-slate-900 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/80 text-[0.85rem] shadow-2xs">
                          <CreditCard className="w-4 h-4 text-slate-400" />
                          {client.national_id}
                        </span>
                      </td>

                      {/* Formatted Phone */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-slate-700 font-mono text-[0.85rem] font-semibold">
                          <Phone className="w-4 h-4 text-slate-400 stroke-[2]" />
                          <span>{client.phone}</span>
                        </div>
                      </td>

                      {/* Risk Badge */}
                      <td className="px-6 py-4">{renderRiskBadge(client)}</td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingClient(client)}
                            title="Editar Conductor"
                            className="p-2.5 rounded-xl text-blue-600 bg-blue-50 hover:bg-blue-100 active:scale-95 transition-all cursor-pointer shadow-2xs"
                          >
                            <Pencil className="w-4.5 h-4.5 stroke-[2.2]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingClient(client)}
                            title="Eliminar Conductor"
                            className="p-2.5 rounded-xl text-red-600 bg-red-50 hover:bg-red-100 active:scale-95 transition-all cursor-pointer shadow-2xs"
                          >
                            <Trash2 className="w-4.5 h-4.5 stroke-[2.2]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Dynamic Pagination Bar (6 rows max per page) */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Register Modal */}
      <BaseModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        title="Registrar Nuevo Conductor"
        subtitle="Ingresa la información personal y de contacto"
        maxWidth="md"
        icon={<UserPlus className="w-5.5 h-5.5 stroke-[2] text-blue-600" />}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {/* National ID (Cedula) */}
          <div>
            <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Cédula
            </label>
            <div className="relative">
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={10}
                placeholder="Ej. 0928374610"
                value={formData.national_id}
                onBlur={() => setTouched({ ...touched, national_id: true })}
                onChange={(e) => {
                  const numeric = sanitizeNumericInput(e.target.value, 10);
                  setFormData({ ...formData, national_id: numeric });
                }}
                className={`w-full pl-3.5 pr-10 py-2.5 text-[0.9rem] rounded-xl font-mono text-slate-800 transition-all focus:outline-none ${
                  showCedulaSuccess
                    ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                    : showCedulaError
                    ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                    : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                }`}
              />
              {showCedulaSuccess && (
                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
              {showCedulaError && (
                <AlertCircle className="w-4.5 h-4.5 text-red-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
            </div>
            {showCedulaError ? (
              <span className="flex items-center gap-1 text-[0.75rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                {cedulaValidation.error || 'Cédula inválida (Módulo 10). Debe tener 10 dígitos.'}
              </span>
            ) : (
              <span className="block text-[0.75rem] text-slate-500 mt-1 font-medium">
                10 dígitos numéricos según Registro Civil de Ecuador (Módulo 10).
              </span>
            )}
          </div>

          {/* Names and Surnames */}
          <div className="grid grid-cols-2 gap-3">
            {/* First Name */}
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Nombres
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={40}
                  placeholder="Carlos"
                  value={formData.first_name}
                  onBlur={() => setTouched({ ...touched, first_name: true })}
                  onChange={(e) => {
                    const sanitized = sanitizeTextInput(e.target.value, 40);
                    const letters = sanitized.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '');
                    setFormData({ ...formData, first_name: letters });
                  }}
                  className={`w-full pl-3.5 pr-9 py-2.5 text-[0.9rem] rounded-xl text-slate-800 transition-all focus:outline-none ${
                    showFirstNameSuccess
                      ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                      : showFirstNameError
                      ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                      : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
                {showFirstNameSuccess && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
                {showFirstNameError && (
                  <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
              {showFirstNameError ? (
                <span className="flex items-center gap-1 text-[0.725rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
                  {firstNameValidation.error || 'Debe tener 3 a 40 letras.'}
                </span>
              ) : (
                <span className="block text-[0.725rem] text-slate-500 mt-1 font-medium">
                  Solo letras (3 a 40 car.).
                </span>
              )}
            </div>

            {/* Last Name */}
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Apellidos
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={40}
                  placeholder="Mendoza"
                  value={formData.last_name}
                  onBlur={() => setTouched({ ...touched, last_name: true })}
                  onChange={(e) => {
                    const sanitized = sanitizeTextInput(e.target.value, 40);
                    const letters = sanitized.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '');
                    setFormData({ ...formData, last_name: letters });
                  }}
                  className={`w-full pl-3.5 pr-9 py-2.5 text-[0.9rem] rounded-xl text-slate-800 transition-all focus:outline-none ${
                    showLastNameSuccess
                      ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                      : showLastNameError
                      ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                      : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
                {showLastNameSuccess && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
                {showLastNameError && (
                  <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
              {showLastNameError ? (
                <span className="flex items-center gap-1 text-[0.725rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
                  {lastNameValidation.error || 'Debe tener 3 a 40 letras.'}
                </span>
              ) : (
                <span className="block text-[0.725rem] text-slate-500 mt-1 font-medium">
                  Solo letras (3 a 40 car.).
                </span>
              )}
            </div>
          </div>

          {/* Phone */}
          <div>
            <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Teléfono
            </label>
            <div className="relative">
              <input
                type="text"
                required
                maxLength={17}
                placeholder="+593 98 472 8192"
                value={formData.phone}
                onBlur={() => setTouched({ ...touched, phone: true })}
                onKeyDown={(e) => {
                  // Prevent deleting the '+593' prefix
                  if (
                    e.key === 'Backspace' &&
                    e.currentTarget.selectionStart !== null &&
                    e.currentTarget.selectionStart <= 5 &&
                    e.currentTarget.selectionEnd !== null &&
                    e.currentTarget.selectionEnd <= 5
                  ) {
                    e.preventDefault();
                  }
                }}
                onChange={(e) => {
                  const formatted = formatEcuadorianPhone(e.target.value);
                  setFormData({ ...formData, phone: formatted });
                }}
                className={`w-full pl-3.5 pr-10 py-2.5 text-[0.9rem] rounded-xl text-slate-800 font-mono transition-all focus:outline-none ${
                  showPhoneSuccess
                    ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                    : showPhoneError
                    ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                    : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                }`}
              />
              {showPhoneSuccess && (
                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
              {showPhoneError && (
                <AlertCircle className="w-4.5 h-4.5 text-red-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
            </div>
            {showPhoneError ? (
              <span className="flex items-center gap-1 text-[0.75rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                {phoneValidation.error || 'Formato telefónico inválido (+593 9X XXX XXXX).'}
              </span>
            ) : (
              <span className="block text-[0.75rem] text-slate-500 mt-1 font-medium">
                Formato internacional: +593 9X XXX XXXX (móvil Ecuador).
              </span>
            )}
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={() => setIsRegisterOpen(false)}
              className="flex-1 px-4 py-2.5 text-[0.9rem] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 text-[0.9rem] font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 rounded-xl shadow-sm transition-all cursor-pointer"
            >
              Guardar Conductor
            </button>
          </div>
        </form>
      </BaseModal>

      {/* Edit Client Modal */}
      <EditClientModal
        isOpen={!!editingClient}
        client={editingClient}
        onClose={() => setEditingClient(null)}
        onSave={handleSaveEdit}
      />

      {/* Reusable Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={!!deletingClient}
        title="Eliminar Conductor"
        itemName={deletingClient ? `${deletingClient.first_name} ${deletingClient.last_name}` : ''}
        itemDetail={deletingClient ? `C.I: ${deletingClient.national_id}` : ''}
        onClose={() => setDeletingClient(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default ClientsPage;
