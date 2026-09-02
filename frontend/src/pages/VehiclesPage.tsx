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
import { Vehicle } from '../services/api';
import EditVehicleModal from '../components/modals/EditVehicleModal';
import ConfirmDeleteModal from '../components/modals/ConfirmDeleteModal';
import BaseModal from '../components/common/BaseModal';
import Pagination from '../components/common/Pagination';
import {
  validateEcuadorianLicensePlate,
  formatEcuadorianLicensePlate,
} from '../utils/validators';

export interface VehicleRecord extends Vehicle {
  is_active?: boolean;
  year?: number;
  fuel_type?: string;
}

const PAGE_SIZE = 6;

const INITIAL_VEHICLES: VehicleRecord[] = [
  { id: 'v-001', license_plate: 'GBA-4821', brand: 'Toyota', model: 'Hilux 4x4 D-Cab', status: 'AVAILABLE', is_active: true, year: 2024, fuel_type: 'Diésel' },
  { id: 'v-002', license_plate: 'PCK-9012', brand: 'Chevrolet', model: 'D-Max V6 High Country', status: 'RENTED', is_active: true, year: 2023, fuel_type: 'Diésel' },
  { id: 'v-003', license_plate: 'GSE-3341', brand: 'Kia', model: 'Sportage GT-Line', status: 'AVAILABLE', is_active: true, year: 2024, fuel_type: 'Gasolina' },
  { id: 'v-004', license_plate: 'AFK-7128', brand: 'Hyundai', model: 'Tucson Limited AWD', status: 'MAINTENANCE', is_active: true, year: 2022, fuel_type: 'Gasolina' },
  { id: 'v-005', license_plate: 'GSK-1190', brand: 'Nissan', model: 'Frontier PRO-4X', status: 'RENTED', is_active: true, year: 2023, fuel_type: 'Diésel' },
];

export const VehiclesPage: React.FC = () => {
  const [vehicles, setVehicles] = useState<VehicleRecord[]>(INITIAL_VEHICLES);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'AVAILABLE' | 'RENTED' | 'MAINTENANCE'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [deletingVehicle, setDeletingVehicle] = useState<VehicleRecord | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    license_plate: '',
    brand: '',
    model: '',
    year: 2024,
    fuel_type: 'Diésel',
  });

  const [touched, setTouched] = useState({
    license_plate: false,
    brand: false,
    model: false,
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

  // Validations
  const plateValidation = validateEcuadorianLicensePlate(formData.license_plate);
  const hasPlateData = formData.license_plate.trim().length > 0;
  const showPlateError = !plateValidation.isValid && ((touched.license_plate && hasPlateData) || hasSubmitted);
  const showPlateSuccess = plateValidation.isValid && hasPlateData;

  const isFormValid =
    plateValidation.isValid &&
    formData.brand.trim().length >= 2 &&
    formData.model.trim().length >= 2;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);

    if (!isFormValid) return;

    const formattedPlate = formatEcuadorianLicensePlate(formData.license_plate);

    const newVehicle: VehicleRecord = {
      id: `v-${Date.now().toString().slice(-4)}`,
      license_plate: formattedPlate,
      brand: formData.brand.trim(),
      model: formData.model.trim(),
      year: Number(formData.year) || 2024,
      fuel_type: formData.fuel_type,
      status: 'AVAILABLE',
      is_active: true,
    };

    setVehicles([newVehicle, ...vehicles]);
    setFormData({ license_plate: '', brand: '', model: '', year: 2024, fuel_type: 'Diésel' });
    setTouched({ license_plate: false, brand: false, model: false });
    setHasSubmitted(false);
    setIsRegisterOpen(false);
    setCurrentPage(1);
  };

  const handleSaveEdit = (updated: Vehicle) => {
    setVehicles((prev) =>
      prev.map((v) => (v.id === updated.id ? { ...v, ...updated } : v))
    );
  };

  const handleConfirmDelete = () => {
    if (deletingVehicle) {
      setVehicles((prev) =>
        prev.map((v) => (v.id === deletingVehicle.id ? { ...v, is_active: false } : v))
      );
      setDeletingVehicle(null);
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
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[1.2rem] font-extrabold text-slate-900 tracking-tight">Flota de Vehículos</h1>
          <p className="text-[0.9rem] text-slate-500 mt-0.5">Control de inventario, mantenimiento y estados en tiempo real</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormData({ license_plate: '', brand: '', model: '', year: 2024, fuel_type: 'Diésel' });
            setTouched({ license_plate: false, brand: false, model: false });
            setHasSubmitted(false);
            setIsRegisterOpen(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-[0.9rem] font-bold rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
        >
          <Plus className="w-4.5 h-4.5 stroke-[2.5]" />
          Registrar Vehículo
        </button>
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
              onChange={(e) => setSearchTerm(e.target.value.toUpperCase())}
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
              {paginatedVehicles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-[0.9rem]">
                    No se encontraron vehículos que coincidan con la placa buscada.
                  </td>
                </tr>
              ) : (
                paginatedVehicles.map((vehicle) => (
                  <tr key={vehicle.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-mono font-bold text-slate-900 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/80 text-[0.85rem] shadow-2xs">
                        {vehicle.license_plate}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                          <Car className="w-5 h-5 stroke-[2]" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-[0.955rem]">{vehicle.brand} {vehicle.model}</div>
                          <div className="text-[0.85rem] text-slate-400 font-medium">Flota Comercial</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-[0.85rem] font-medium text-slate-700">Año: {vehicle.year || 2024}</div>
                      <div className="text-[0.75rem] text-slate-400 font-semibold">{vehicle.fuel_type || 'Gasolina'}</div>
                    </td>
                    <td className="px-6 py-4">
                      {statusBadge(vehicle.status)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingVehicle(vehicle)}
                          title="Editar Vehículo"
                          className="p-2.5 rounded-xl text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4.5 h-4.5 stroke-[2.2]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingVehicle(vehicle)}
                          title="Eliminar Vehículo"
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
              Placa Vehicular (Ecuador - ANT)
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
                {plateValidation.error || 'Formato de placa inválido (3 letras y 3-4 dígitos).'}
              </span>
            ) : (
              <span className="block text-[0.75rem] text-slate-500 mt-1 font-medium">
                Normativa ANT: 3 letras (inicial provincial) + 3 o 4 dígitos (Ej. GBA-4821).
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Marca
              </label>
              <input
                type="text"
                required
                placeholder="Toyota"
                value={formData.brand}
                onBlur={() => setTouched({ ...touched, brand: true })}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Modelo
              </label>
              <input
                type="text"
                required
                placeholder="Hilux 4x4"
                value={formData.model}
                onBlur={() => setTouched({ ...touched, model: true })}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Año Fabricación
              </label>
              <input
                type="number"
                required
                min={2000}
                max={2030}
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Combustible
              </label>
              <select
                value={formData.fuel_type}
                onChange={(e) => setFormData({ ...formData, fuel_type: e.target.value })}
                className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 font-medium"
              >
                <option value="Gasolina">Gasolina</option>
                <option value="Diésel">Diésel</option>
                <option value="Híbrido">Híbrido</option>
                <option value="Eléctrico">Eléctrico</option>
              </select>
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
