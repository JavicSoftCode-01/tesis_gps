import React, { useState } from 'react';
import {
  UserPlus,
  Search,
  Phone,
  CreditCard,
  Pencil,
  Trash2,
  X,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import EditClientModal, { ExtendedClient } from '../components/modals/EditClientModal';
import ConfirmDeleteModal from '../components/modals/ConfirmDeleteModal';
import { useToast } from '../context/ToastContext';
import { createClientApi } from '../services/api';
import {
  validateEcuadorianCedula,
  validatePersonName,
  validatePhoneNumber,
  formatEcuadorianPhone,
} from '../utils/validators';

export interface ExtendedClientRecord extends ExtendedClient {
  high_risk_count?: number;
  medium_risk_count?: number;
}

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

  // Filter active clients
  const activeClients = clients.filter((c) => c.is_active !== false);

  const filtered = activeClients.filter(
    (c) =>
      c.national_id.includes(searchTerm) ||
      c.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.last_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Real-time Validation States
  const cedulaValidation = validateEcuadorianCedula(formData.national_id);
  const firstNameValidation = validatePersonName(formData.first_name, 'El nombre');
  const lastNameValidation = validatePersonName(formData.last_name, 'El apellido');
  const phoneValidation = validatePhoneNumber(formData.phone);

  const isFormValid =
    cedulaValidation.isValid &&
    firstNameValidation.isValid &&
    lastNameValidation.isValid &&
    phoneValidation.isValid;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();

    // Mark all fields as touched to display errors if any
    setTouched({
      national_id: true,
      first_name: true,
      last_name: true,
      phone: true,
    });

    if (!isFormValid) {
      return; // UI already highlights invalid fields with red borders and messages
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
    setIsRegisterOpen(false);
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[1.2rem] font-extrabold text-slate-900 tracking-tight">Directorio de Conductores</h1>
          <p className="text-[0.9rem] text-slate-500 mt-0.5">Gestión de clientes y calificación de conducta por IA</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormData({ national_id: '', first_name: '', last_name: '', phone: '+593' });
            setTouched({ national_id: false, first_name: false, last_name: false, phone: false });
            setIsRegisterOpen(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-[0.9rem] font-bold rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
        >
          <UserPlus className="w-4.5 h-4.5 stroke-[2.5]" />
          Registrar Conductor
        </button>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        {/* Search Toolbar */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/40">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por cédula, nombre o apellido..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 text-[0.9rem] bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 placeholder:text-slate-400 font-medium"
            />
          </div>
          <span className="text-[0.85rem] font-bold text-slate-500">{filtered.length} conductores activos</span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[0.9rem] text-slate-600">
            <thead className="bg-slate-50 text-[0.85rem] uppercase font-bold text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4">Conductor</th>
                <th className="px-6 py-4">Cédula / Identificación</th>
                <th className="px-6 py-4">Teléfono</th>
                <th className="px-6 py-4">Calificación de Riesgo IA</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-[0.9rem]">
                    No se encontraron clientes que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                filtered.map((client) => (
                  <tr key={client.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-500 text-white font-extrabold text-[0.955rem] flex items-center justify-center shadow-xs">
                          {client.first_name[0]}{client.last_name[0]}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-[0.955rem]">
                            {client.first_name} {client.last_name}
                          </div>
                          <div className="text-[0.85rem] text-slate-400 font-medium">Cliente Registrado</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 font-mono font-bold text-slate-800 text-[0.85rem]">
                        <CreditCard className="w-4.5 h-4.5 text-slate-400" />
                        {client.national_id}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-700 text-[0.85rem] font-medium">
                        <Phone className="w-4.5 h-4.5 text-slate-400" />
                        {client.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4">{renderRiskBadge(client)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Pencil Icon for Edit */}
                        <button
                          type="button"
                          onClick={() => setEditingClient(client)}
                          title="Editar Conductor"
                          className="p-2.5 rounded-xl text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4.5 h-4.5 stroke-[2.2]" />
                        </button>
                        {/* Trash Icon for Delete */}
                        <button
                          type="button"
                          onClick={() => setDeletingClient(client)}
                          title="Eliminar Conductor"
                          className="p-2.5 rounded-xl text-red-600 bg-red-50 hover:bg-red-100 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4.5 h-4.5 stroke-[2.2]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register Modal (Protected from backdrop closing) */}
      {isRegisterOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <UserPlus className="w-5.5 h-5.5 stroke-[2]" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-[1.1rem]">Registrar Nuevo Conductor</h3>
                  <p className="text-[0.85rem] text-slate-400">Ingresa la información personal y de contacto</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRegisterOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              {/* National ID (Cedula) */}
              <div>
                <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Cédula / Identificación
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
                      const numeric = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setFormData({ ...formData, national_id: numeric });
                    }}
                    className={`w-full pl-3.5 pr-10 py-2.5 text-[0.9rem] rounded-xl font-mono text-slate-800 transition-all focus:outline-none ${
                      cedulaValidation.isValid
                        ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                        : touched.national_id
                        ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                        : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                    }`}
                  />
                  {cedulaValidation.isValid && (
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                  {!cedulaValidation.isValid && touched.national_id && (
                    <AlertCircle className="w-4.5 h-4.5 text-red-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                </div>
                {!cedulaValidation.isValid && touched.national_id ? (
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
                        const letters = e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '').slice(0, 40);
                        setFormData({ ...formData, first_name: letters });
                      }}
                      className={`w-full pl-3.5 pr-9 py-2.5 text-[0.9rem] rounded-xl text-slate-800 transition-all focus:outline-none ${
                        firstNameValidation.isValid
                          ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                          : touched.first_name
                          ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                          : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                      }`}
                    />
                    {firstNameValidation.isValid && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    )}
                    {!firstNameValidation.isValid && touched.first_name && (
                      <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    )}
                  </div>
                  {!firstNameValidation.isValid && touched.first_name ? (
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
                        const letters = e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '').slice(0, 40);
                        setFormData({ ...formData, last_name: letters });
                      }}
                      className={`w-full pl-3.5 pr-9 py-2.5 text-[0.9rem] rounded-xl text-slate-800 transition-all focus:outline-none ${
                        lastNameValidation.isValid
                          ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                          : touched.last_name
                          ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                          : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                      }`}
                    />
                    {lastNameValidation.isValid && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    )}
                    {!lastNameValidation.isValid && touched.last_name && (
                      <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    )}
                  </div>
                  {!lastNameValidation.isValid && touched.last_name ? (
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
                      phoneValidation.isValid
                        ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                        : touched.phone
                        ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                        : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                    }`}
                  />
                  {phoneValidation.isValid && (
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                  {!phoneValidation.isValid && touched.phone && (
                    <AlertCircle className="w-4.5 h-4.5 text-red-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                </div>
                {!phoneValidation.isValid && touched.phone ? (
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
                  className="flex-1 px-4 py-2.5 text-[0.9rem] font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  Guardar Conductor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
