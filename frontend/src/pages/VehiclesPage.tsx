import React, { useState, useEffect } from 'react';
import {
  Car,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Pencil,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import {
  Vehicle,
  fetchVehiclesApi,
  createVehicleApi,
  updateVehicleApi,
  deleteVehicleApi,
} from '../services/api';
import EditVehicleModal from '../components/modals/EditVehicleModal';
import ConfirmDeleteModal from '../components/modals/ConfirmDeleteModal';
import BaseModal from '../components/common/BaseModal';
import Pagination from '../components/common/Pagination';
import SearchableSelect, { SearchableSelectOption } from '../components/common/SearchableSelect';
import { useToast } from '../context/ToastContext';
import {
  validateEcuadorianLicensePlate,
  formatEcuadorianLicensePlate,
  validateVehicleText,
  validateVehicleYear,
} from '../utils/validators';
import {
  sanitizeLicensePlateInput,
  sanitizeTextInput,
  sanitizeNumericInput,
  containsThreatVector,
} from '../security/inputSanitizer';

export interface VehicleRecord extends Vehicle {
  is_active?: boolean;
  year?: number;
  fuel_type?: string;
}

const PAGE_SIZE = 6;

const fuelOptions: SearchableSelectOption[] = [
  { value: 'Diésel', label: 'Diésel', keywords: ['diesel', 'combustible', 'petroleo'] },
  { value: 'Gasolina', label: 'Gasolina', keywords: ['gasolina', 'super', 'extra', 'ecopais'] },
  { value: 'Híbrido', label: 'Híbrido', keywords: ['hibrido', 'hev', 'phev'] },
  { value: 'Eléctrico', label: 'Eléctrico', keywords: ['electrico', 'ev', 'bateria'] },
];

export const VehiclesPage: React.FC = () => {
  const { showToast } = useToast();
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'AVAILABLE' | 'RENTED' | 'MAINTENANCE'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [deletingVehicle, setDeletingVehicle] = useState<VehicleRecord | null>(null);

  // Load vehicles from relational database
  const loadVehicles = async () => {
    try {
      setLoading(true);
      const data = await fetchVehiclesApi();
      setVehicles(data);
    } catch {
      showToast('Error al conectar con la base de datos de vehículos.', 'error', 4000);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  // Form State without preloaded values
  const [formData, setFormData] = useState<{
    license_plate: string;
    brand: string;
    model: string;
    year: string | number;
    fuel_type: string;
  }>({
    license_plate: '',
    brand: '',
    model: '',
    year: '',
    fuel_type: '',
  });

  const [touched, setTouched] = useState({
    license_plate: false,
    brand: false,
    model: false,
    year: false,
  });

  const [hasSubmitted, setHasSubmitted] = useState(false);

  // Reset pagination on search or tab filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  // Only display active vehicles
  const activeVehiclesList = vehicles.filter((v) => v.is_active !== false);

  // Tab counts
  const countAll = activeVehiclesList.length;
  const countAvailable = activeVehiclesList.filter((v) => v.status === 'AVAILABLE').length;
  const countRented = activeVehiclesList.filter((v) => v.status === 'RENTED').length;
  const countMaintenance = activeVehiclesList.filter((v) => v.status === 'MAINTENANCE').length;

  // Operational Priority Sorting:
  // 1. Disponibles (Rank 1 - First)
  // 2. En Ruta Activa (Rank 2 - Middle)
  // 3. En Mantenimiento (Rank 3 - Last)
  // Inside each group, newest vehicles remain on top.
  const sortedVehicles = [...activeVehiclesList].sort((a, b) => {
    const statusRank: Record<Vehicle['status'], number> = {
      AVAILABLE: 1,
      RENTED: 2,
      MAINTENANCE: 3,
    };
    return (statusRank[a.status] || 99) - (statusRank[b.status] || 99);
  });

  // Filter strictly by license plate
  const cleanSearch = searchTerm.trim().toUpperCase().replace(/[\s-]/g, '');
  const filtered = sortedVehicles.filter((v) => {
    const cleanPlate = v.license_plate.toUpperCase().replace(/[\s-]/g, '');
    const matchesSearch = cleanSearch === '' || cleanPlate.includes(cleanSearch);
    const matchesStatus = statusFilter === 'ALL' || v.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE) || 1;
  const paginatedVehicles = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // Real-time Validations
  const plateValidation = validateEcuadorianLicensePlate(formData.license_plate);
  const brandValidation = validateVehicleText(formData.brand, 'La marca');
  const modelValidation = validateVehicleText(formData.model, 'El modelo');
  const yearValidation = validateVehicleYear(formData.year);

  // Field Data Presence Checks
  const hasPlateData = formData.license_plate.trim().length > 0;
  const hasBrandData = formData.brand.trim().length > 0;
  const hasModelData = formData.model.trim().length > 0;
  const hasYearData = String(formData.year).trim().length > 0;

  // Validation Display Flags
  const showPlateError = !plateValidation.isValid && ((touched.license_plate && hasPlateData) || hasSubmitted);
  const showPlateSuccess = plateValidation.isValid && hasPlateData;

  const showBrandError = !brandValidation.isValid && ((touched.brand && hasBrandData) || hasSubmitted);
  const showBrandSuccess = brandValidation.isValid && hasBrandData;

  const showModelError = !modelValidation.isValid && ((touched.model && hasModelData) || hasSubmitted);
  const showModelSuccess = modelValidation.isValid && hasModelData;

  const showYearError = !yearValidation.isValid && ((touched.year && hasYearData) || hasSubmitted);
  const showYearSuccess = yearValidation.isValid && hasYearData;

  const isFormValid =
    plateValidation.isValid &&
    brandValidation.isValid &&
    modelValidation.isValid &&
    yearValidation.isValid &&
    formData.fuel_type.trim().length > 0;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);

    if (!isFormValid) {
      if (!formData.fuel_type) {
        showToast('Debes seleccionar un tipo de combustible.', 'warning', 4000);
      }
      return;
    }

    const formattedPlate = formatEcuadorianLicensePlate(formData.license_plate);

    try {
      const created = await createVehicleApi({
        license_plate: formattedPlate,
        brand: formData.brand.trim(),
        model: formData.model.trim(),
        year: Number(formData.year) || undefined,
        fuel_type: formData.fuel_type,
        status: 'AVAILABLE',
      });

      setVehicles([created, ...vehicles]);
      setFormData({ license_plate: '', brand: '', model: '', year: '', fuel_type: '' });
      setTouched({ license_plate: false, brand: false, model: false, year: false });
      setHasSubmitted(false);
      setIsRegisterOpen(false);
      setCurrentPage(1);
      showToast(`Vehículo ${created.brand} ${created.model} (${created.license_plate}) incorporado exitosamente.`, 'success', 5000);
    } catch (err: unknown) {
      const errorMsg = (err as any)?.response?.data?.error || 'Error al registrar el vehículo.';
      showToast(errorMsg, 'error', 5000);
    }
  };

  const handleSaveEdit = async (updated: Vehicle) => {
    const formattedPlate = formatEcuadorianLicensePlate(updated.license_plate);

    try {
      const saved = await updateVehicleApi(updated.id, {
        license_plate: formattedPlate,
        brand: updated.brand.trim(),
        model: updated.model.trim(),
        status: updated.status,
      });

      setVehicles((prev) =>
        prev.map((v) => (v.id === saved.id ? { ...v, ...saved } : v))
      );
      showToast('Información del vehículo actualizada en la base de datos.', 'success', 4000);
    } catch (err: unknown) {
      const errorMsg = (err as any)?.response?.data?.error || 'Error al actualizar el vehículo.';
      showToast(errorMsg, 'error', 5000);
    }
  };

  const handleConfirmDelete = async () => {
    if (deletingVehicle) {
      try {
        await deleteVehicleApi(deletingVehicle.id);
        setVehicles((prev) => prev.filter((v) => v.id !== deletingVehicle.id));
        showToast(`Vehículo ${deletingVehicle.brand} ${deletingVehicle.model} (${deletingVehicle.license_plate}) retirado de la flota.`, 'info', 4000);
        setDeletingVehicle(null);
      } catch (err: unknown) {
        const errorMsg = (err as any)?.response?.data?.error || 'Error al retirar el vehículo.';
        showToast(errorMsg, 'error', 5000);
      }
    }
  };

  const statusBadge = (status: Vehicle['status']) => {
    switch (status) {
      case 'AVAILABLE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[0.85rem] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
            <CheckCircle2 className="w-4 h-4 stroke-[2.2]" /> Disponible
          </span>
        );
      case 'RENTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[0.85rem] font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
            <Clock className="w-4 h-4 stroke-[2.2]" /> En Ruta Activa
          </span>
        );
      case 'MAINTENANCE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[0.85rem] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
            <AlertTriangle className="w-4 h-4 stroke-[2.2]" /> Mantenimiento
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Enterprise Header Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200/80 flex items-center justify-center shadow-2xs flex-shrink-0">
            <Car className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[0.725rem] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200/80 font-mono shadow-2xs">
                Gestión Operativa • Inventario
              </span>
            </div>
            <h1 className="text-[1.25rem] font-extrabold text-slate-900 tracking-tight">
              Flota de Vehículos
            </h1>
            <p className="text-[0.875rem] text-slate-500 font-medium">
              Control de inventario vehicular, tipos de combustible, mantenimiento y monitoreo en tiempo real
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-center flex-shrink-0">
          <button
            type="button"
            onClick={() => {
              setFormData({ license_plate: '', brand: '', model: '', year: '', fuel_type: '' });
              setTouched({ license_plate: false, brand: false, model: false, year: false });
              setHasSubmitted(false);
              setIsRegisterOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-[0.875rem] font-bold rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5 stroke-[2.5]" />
            Registrar Vehículo
          </button>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
        {/* Search and Translucent Tabs Filter Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50/40">
          {/* Search Box (Search strictly by License Plate) */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por placa..."
              value={searchTerm}
              onChange={(e) => {
                const threat = containsThreatVector(e.target.value);
                if (threat.isMalicious) {
                  showToast('Caracteres no permitidos neutralizados por seguridad.', 'warning', 3000);
                }
                setSearchTerm(sanitizeLicensePlateInput(e.target.value, 8));
              }}
              className="w-full pl-11 pr-4 py-2.5 text-[0.9rem] font-mono uppercase bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 placeholder:text-slate-400 placeholder:normal-case font-medium shadow-2xs"
            />
          </div>

          {/* Interactive Tabs Filter (Matching Soft Translucent Corporate Palette) */}
          <div className="flex flex-wrap items-center gap-2">
            {/* 1. Tab: Disponibles */}
            <button
              type="button"
              onClick={() => setStatusFilter('AVAILABLE')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[0.85rem] font-bold transition-all cursor-pointer shadow-2xs ${
                statusFilter === 'AVAILABLE'
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 ring-2 ring-emerald-500/20'
                  : 'bg-emerald-50/70 text-emerald-700/80 border border-emerald-200/60 hover:bg-emerald-100/70 hover:text-emerald-900'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 stroke-[2.2]" />
              <span>Disponibles</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-xs font-mono font-extrabold ${
                  statusFilter === 'AVAILABLE'
                    ? 'bg-emerald-200 text-emerald-950'
                    : 'bg-emerald-100/80 text-emerald-800'
                }`}
              >
                {countAvailable}
              </span>
            </button>

            {/* 2. Tab: En Ruta */}
            <button
              type="button"
              onClick={() => setStatusFilter('RENTED')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[0.85rem] font-bold transition-all cursor-pointer shadow-2xs ${
                statusFilter === 'RENTED'
                  ? 'bg-blue-100 text-blue-900 border border-blue-300 ring-2 ring-blue-500/20'
                  : 'bg-blue-50/70 text-blue-700/80 border border-blue-200/60 hover:bg-blue-100/70 hover:text-blue-900'
              }`}
            >
              <Clock className="w-4 h-4 stroke-[2.2]" />
              <span>En Ruta</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-xs font-mono font-extrabold ${
                  statusFilter === 'RENTED'
                    ? 'bg-blue-200 text-blue-950'
                    : 'bg-blue-100/80 text-blue-800'
                }`}
              >
                {countRented}
              </span>
            </button>

            {/* 3. Tab: Mantenimiento */}
            <button
              type="button"
              onClick={() => setStatusFilter('MAINTENANCE')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[0.85rem] font-bold transition-all cursor-pointer shadow-2xs ${
                statusFilter === 'MAINTENANCE'
                  ? 'bg-amber-100 text-amber-900 border border-amber-300 ring-2 ring-amber-500/20'
                  : 'bg-amber-50/70 text-amber-700/80 border border-amber-200/60 hover:bg-amber-100/70 hover:text-amber-900'
              }`}
            >
              <AlertTriangle className="w-4 h-4 stroke-[2.2]" />
              <span>Mantenimiento</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-xs font-mono font-extrabold ${
                  statusFilter === 'MAINTENANCE'
                    ? 'bg-amber-200 text-amber-950'
                    : 'bg-amber-100/80 text-amber-800'
                }`}
              >
                {countMaintenance}
              </span>
            </button>

            {/* 4. Tab: Todos (At the right end) */}
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[0.85rem] font-bold transition-all cursor-pointer shadow-2xs ${
                statusFilter === 'ALL'
                  ? 'bg-slate-200 text-slate-900 border border-slate-300 ring-2 ring-slate-500/20'
                  : 'bg-slate-100/70 text-slate-700/80 border border-slate-200/60 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              <Car className="w-4 h-4 stroke-[2]" />
              <span>Todos</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-xs font-mono font-extrabold ${
                  statusFilter === 'ALL'
                    ? 'bg-slate-300 text-slate-950'
                    : 'bg-slate-200/80 text-slate-800'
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
                <th className="px-6 py-4">Placa</th>
                <th className="px-6 py-4">Vehículo</th>
                <th className="px-6 py-4">Especificaciones</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-[0.9rem]">
                    Cargando flota vehicular desde la base de datos...
                  </td>
                </tr>
              ) : vehicles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-[0.9rem]">
                    No hay vehículos registrados en la flota. Haz clic en '+ Registrar Vehículo' para agregar el primero.
                  </td>
                </tr>
              ) : paginatedVehicles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-[0.9rem]">
                    No se encontraron vehículos que coincidan con la búsqueda o filtro.
                  </td>
                </tr>
              ) : (
                paginatedVehicles.map((vehicle) => {
                  const avatarStyles =
                    vehicle.status === 'AVAILABLE'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80'
                      : vehicle.status === 'RENTED'
                      ? 'bg-blue-50 text-blue-800 border-blue-200/80'
                      : 'bg-amber-50 text-amber-800 border-amber-200/80';

                  const subtitleText =
                    vehicle.status === 'AVAILABLE'
                      ? 'Flota Operativa • Lista para Alquilar'
                      : vehicle.status === 'RENTED'
                      ? 'En Servicio Activo • Monitoreo GPS'
                      : 'Mantenimiento Preventivo / Taller';

                  return (
                    <tr key={vehicle.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Monospace License Plate Chip */}
                      <td className="px-6 py-4">
                        <span className="font-mono font-bold text-slate-900 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/80 text-[0.85rem] shadow-2xs">
                          {vehicle.license_plate}
                        </span>
                      </td>

                      {/* Vehicle Brand/Model & Semantic Avatar */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold border shadow-2xs transition-transform ${avatarStyles}`}
                          >
                            <Car className="w-5 h-5 stroke-[2.2]" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-[0.955rem]">
                              {vehicle.brand} {vehicle.model}
                            </div>
                            <div className="text-[0.8rem] text-slate-400 font-medium mt-0.5">
                              {subtitleText}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Specifications */}
                      <td className="px-6 py-4">
                        <div className="text-[0.85rem] font-medium text-slate-800">
                          Año {vehicle.year || 2024}
                        </div>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold text-[0.75rem] border border-slate-200/70">
                          {vehicle.fuel_type || 'Gasolina'}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td className="px-6 py-4">
                        {statusBadge(vehicle.status)}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingVehicle(vehicle)}
                            title="Editar Vehículo"
                            className="p-2.5 rounded-xl text-blue-600 bg-blue-50 hover:bg-blue-100 active:scale-95 transition-all cursor-pointer shadow-2xs"
                          >
                            <Pencil className="w-4.5 h-4.5 stroke-[2.2]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingVehicle(vehicle)}
                            title="Eliminar Vehículo"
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

      {/* Register Vehicle Modal */}
      <BaseModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        title="Registrar Nuevo Vehículo"
        subtitle="Ingresa los datos para incorporar a la flota"
        maxWidth="md"
        icon={<Car className="w-5.5 h-5.5 stroke-[2] text-blue-600" />}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {/* License Plate with ANT validation */}
          <div>
            <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Placa Vehicular
            </label>
            <div className="relative">
              <input
                type="text"
                required
                maxLength={8}
                placeholder="Ej. GBA-4821"
                value={formData.license_plate}
                onBlur={() => setTouched({ ...touched, license_plate: true })}
                onChange={(e) => {
                  const formatted = formatEcuadorianLicensePlate(e.target.value);
                  setFormData({ ...formData, license_plate: formatted });
                }}
                className={`w-full pl-3.5 pr-10 py-2.5 text-[0.9rem] rounded-xl font-mono uppercase text-slate-800 transition-all focus:outline-none ${
                  showPlateSuccess
                    ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                    : showPlateError
                    ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                    : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                }`}
              />
              {showPlateSuccess && (
                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
              {showPlateError && (
                <AlertCircle className="w-4.5 h-4.5 text-red-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
            </div>
            {showPlateError ? (
              <span className="flex items-center gap-1 text-[0.75rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                {plateValidation.error || 'Formato de placa inválido (3 letras y 4 dígitos).'}
              </span>
            ) : (
              <span className="block text-[0.75rem] text-slate-500 mt-1 font-medium">
                Normativa ANT: 3 letras (inicial provincial) + 4 dígitos (Ej. GBA-4821).
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Brand */}
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Marca
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="Toyota"
                  maxLength={30}
                  value={formData.brand}
                  onBlur={() => setTouched({ ...touched, brand: true })}
                  onChange={(e) => {
                    const sanitized = sanitizeTextInput(e.target.value, 30);
                    setFormData({ ...formData, brand: sanitized });
                  }}
                  className={`w-full pl-3.5 pr-9 py-2.5 text-[0.9rem] rounded-xl text-slate-800 transition-all focus:outline-none ${
                    showBrandSuccess
                      ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                      : showBrandError
                      ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                      : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
                {showBrandSuccess && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
                {showBrandError && (
                  <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
              {showBrandError ? (
                <span className="flex items-center gap-1 text-[0.725rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
                  {brandValidation.error || 'Mínimo 2 letras.'}
                </span>
              ) : (
                <span className="block text-[0.725rem] text-slate-500 mt-1 font-medium">
                  Marca comercial.
                </span>
              )}
            </div>

            {/* Model */}
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Modelo
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="Hilux 4x4"
                  maxLength={30}
                  value={formData.model}
                  onBlur={() => setTouched({ ...touched, model: true })}
                  onChange={(e) => {
                    const sanitized = sanitizeTextInput(e.target.value, 30);
                    setFormData({ ...formData, model: sanitized });
                  }}
                  className={`w-full pl-3.5 pr-9 py-2.5 text-[0.9rem] rounded-xl text-slate-800 transition-all focus:outline-none ${
                    showModelSuccess
                      ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                      : showModelError
                      ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                      : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
                {showModelSuccess && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
                {showModelError && (
                  <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
              {showModelError ? (
                <span className="flex items-center gap-1 text-[0.725rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
                  {modelValidation.error || 'Mínimo 2 letras.'}
                </span>
              ) : (
                <span className="block text-[0.725rem] text-slate-500 mt-1 font-medium">
                  Línea o versión.
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Manufacturing Year */}
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Año Fabricación
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  placeholder="Ej. 2024"
                  value={formData.year}
                  onBlur={() => setTouched({ ...touched, year: true })}
                  onChange={(e) => {
                    const numeric = sanitizeNumericInput(e.target.value, 4);
                    setFormData({ ...formData, year: numeric });
                  }}
                  className={`w-full pl-3.5 pr-9 py-2.5 text-[0.9rem] rounded-xl font-mono text-slate-800 transition-all focus:outline-none ${
                    showYearSuccess
                      ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                      : showYearError
                      ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                      : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
                {showYearSuccess && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
                {showYearError && (
                  <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
              {showYearError ? (
                <span className="flex items-center gap-1 text-[0.725rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
                  {yearValidation.error || 'Año entre 2000 y 2030.'}
                </span>
              ) : (
                <span className="block text-[0.725rem] text-slate-500 mt-1 font-medium">
                  Año (2000 a 2030).
                </span>
              )}
            </div>

            {/* Custom Searchable Fuel Selector with Search Bar */}
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Combustible
              </label>
              <SearchableSelect
                options={fuelOptions}
                value={formData.fuel_type}
                onChange={(val) => setFormData({ ...formData, fuel_type: val })}
                placeholder="-- Seleccionar --"
                searchPlaceholder="Buscar tipo..."
                dropdownPosition="auto"
              />
              <span className="block text-[0.725rem] text-slate-500 mt-1 font-medium">
                Tipo de propulsión.
              </span>
            </div>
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
              Guardar Vehículo
            </button>
          </div>
        </form>
      </BaseModal>

      {/* Edit Vehicle Modal */}
      <EditVehicleModal
        isOpen={!!editingVehicle}
        vehicle={editingVehicle}
        onClose={() => setEditingVehicle(null)}
        onSave={handleSaveEdit}
      />

      {/* Reusable Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={!!deletingVehicle}
        title="Eliminar Vehículo"
        itemName={deletingVehicle ? `${deletingVehicle.brand} ${deletingVehicle.model}` : ''}
        itemDetail={deletingVehicle ? `Placa: ${deletingVehicle.license_plate}` : ''}
        onClose={() => setDeletingVehicle(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default VehiclesPage;
