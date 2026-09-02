import React, { useState } from 'react';
import {
  Car,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Pencil,
  Trash2,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { Vehicle } from '../services/api';
import EditVehicleModal from '../components/modals/EditVehicleModal';
import ConfirmDeleteModal from '../components/modals/ConfirmDeleteModal';
import SearchableSelect from '../components/common/SearchableSelect';

export interface VehicleRecord extends Vehicle {
  is_active?: boolean;
  year?: number;
  fuel_type?: string;
}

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
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [deletingVehicle, setDeletingVehicle] = useState<VehicleRecord | null>(null);
  const [formData, setFormData] = useState({ license_plate: '', brand: '', model: '', year: 2024, fuel_type: 'Diésel' });

  // Only display active vehicles
  const activeVehiclesList = vehicles.filter((v) => v.is_active !== false);

  const filtered = activeVehiclesList.filter((v) => {
    const matchesSearch =
      v.license_plate.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.model.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || v.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.license_plate || !formData.brand || !formData.model) return;

    const newVehicle: VehicleRecord = {
      id: `v-${Date.now().toString().slice(-4)}`,
      license_plate: formData.license_plate.toUpperCase(),
      brand: formData.brand,
      model: formData.model,
      year: Number(formData.year) || 2024,
      fuel_type: formData.fuel_type,
      status: 'AVAILABLE',
      is_active: true,
    };

    setVehicles([newVehicle, ...vehicles]);
    setFormData({ license_plate: '', brand: '', model: '', year: 2024, fuel_type: 'Diésel' });
    setIsRegisterOpen(false);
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
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[0.85rem] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-4 h-4 stroke-[2.2]" /> Disponible
          </span>
        );
      case 'RENTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[0.85rem] font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-4 h-4 stroke-[2.2]" /> En Ruta Activa
          </span>
        );
      case 'MAINTENANCE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[0.85rem] font-bold bg-amber-50 text-amber-700 border border-amber-200">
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
          onClick={() => setIsRegisterOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-[0.9rem] font-bold rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
        >
          <Plus className="w-4.5 h-4.5 stroke-[2.5]" />
          Registrar Vehículo
        </button>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        {/* Filter and Search Toolbar */}
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/40">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por placa, marca o modelo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 text-[0.9rem] bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 placeholder:text-slate-400 font-medium"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4.5 h-4.5 text-slate-400" />
            <span className="text-[0.85rem] font-bold text-slate-500 uppercase mr-1">Filtrar:</span>
            <div className="flex bg-slate-200/60 p-1 rounded-xl gap-1 text-[0.85rem] font-semibold">
              {(['ALL', 'AVAILABLE', 'RENTED', 'MAINTENANCE'] as const).map((st) => (
                <button
                  type="button"
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    statusFilter === st ? 'bg-white text-blue-600 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'ALL'
                    ? 'Todos'
                    : st === 'AVAILABLE'
                    ? 'Disponibles'
                    : st === 'RENTED'
                    ? 'En Ruta'
                    : 'Mantenimiento'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[0.9rem] text-slate-600">
            <thead className="bg-slate-50 text-[0.85rem] uppercase font-bold text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4">Placa</th>
                <th className="px-6 py-4">Vehículo</th>
                <th className="px-6 py-4">Especificaciones</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-[0.9rem]">
                    No se encontraron vehículos que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                filtered.map((vehicle) => (
                  <tr key={vehicle.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-mono font-bold text-[0.9rem] bg-slate-100 px-2.5 py-1 rounded-lg text-slate-900 border border-slate-200">
                        {vehicle.license_plate}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                          <Car className="w-5.5 h-5.5 stroke-[2]" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-[0.955rem]">{vehicle.brand}</div>
                          <div className="text-[0.85rem] text-slate-500 font-medium">{vehicle.model}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-[0.85rem] text-slate-600">
                        <span>Año: <strong>{vehicle.year || 2024}</strong></span> • <span>{vehicle.fuel_type || 'Diésel'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">{statusBadge(vehicle.status)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Pencil Icon for Edit */}
                        <button
                          type="button"
                          onClick={() => setEditingVehicle(vehicle)}
                          title="Editar Vehículo"
                          className="p-2.5 rounded-xl text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4.5 h-4.5 stroke-[2.2]" />
                        </button>
                        {/* Trash Icon for Delete */}
                        <button
                          type="button"
                          onClick={() => setDeletingVehicle(vehicle)}
                          disabled={vehicle.status === 'RENTED'}
                          title={vehicle.status === 'RENTED' ? 'No se puede eliminar mientras esté en ruta' : 'Eliminar'}
                          className="p-2.5 rounded-xl text-red-600 bg-red-50 hover:bg-red-100 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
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

      {/* Register Modal */}
      {isRegisterOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Car className="w-5.5 h-5.5 stroke-[2]" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-[1.1rem]">Registrar Nuevo Vehículo</h3>
                  <p className="text-[0.85rem] text-slate-400">Ingresa los datos para incorporar a la flota</p>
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
              <div>
                <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">Placa</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. GBA-1234"
                  value={formData.license_plate}
                  onChange={(e) => setFormData({ ...formData, license_plate: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 uppercase font-mono text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">Marca</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Toyota"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">Modelo</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Hilux 4x4"
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">Año</label>
                  <input
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">Combustible</label>
                  <SearchableSelect
                    options={[
                      { value: 'Diésel', label: 'Diésel', keywords: ['diesel', 'petroleo'] },
                      { value: 'Gasolina', label: 'Gasolina', keywords: ['gasolina', 'super', 'extra'] },
                      { value: 'Híbrido', label: 'Híbrido', keywords: ['hibrido', 'electrico'] },
                    ]}
                    value={formData.fuel_type}
                    onChange={(val) => setFormData({ ...formData, fuel_type: val })}
                    searchPlaceholder="Buscar combustible..."
                  />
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
                  className="flex-1 px-4 py-2.5 text-[0.9rem] font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  Guardar Vehículo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
        itemDetail={deletingVehicle?.license_plate}
        onClose={() => setDeletingVehicle(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default VehiclesPage;
